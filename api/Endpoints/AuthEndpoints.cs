using System.Security.Cryptography;
using System.Text.Json;
using api.Services;
using Dapper;
using Microsoft.AspNetCore.DataProtection;
using Npgsql;
using StackExchange.Redis;

namespace api.Endpoints;

public sealed record AddTokenRequest(string Token);

public static class AuthEndpoints
{
    private const string SessionCookie = "tt2_session";
    private const string StateCookie = "tt2_oauth_state";
    private const string ReturnOriginCookie = "tt2_oauth_return";
    private const string TokenProtectorPurpose = "Tt2ApiToken";
    private static readonly TimeSpan SessionTtl = TimeSpan.FromDays(30);

    // GameHive rate-limits /player/data to once per token every 2 minutes. Reserving this
    // cooldown up front (atomically, before enqueueing) also stops a second sync request
    // for the same token piling up behind one apiconsumer hasn't processed yet.
    private static readonly TimeSpan SyncCooldown = TimeSpan.FromMinutes(2);

    public static void MapAuthEndpoints(this WebApplication app)
    {
        app.MapGet("/auth/discord/login", (HttpContext ctx, DiscordOAuthService discord, IConfiguration config) =>
        {
            var state = GenerateToken();
            ctx.Response.Cookies.Append(StateCookie, state, new CookieOptions
            {
                HttpOnly = true,
                SameSite = SameSiteMode.Lax,
                Secure = ctx.Request.IsHttps,
                MaxAge = TimeSpan.FromMinutes(5),
            });

            // Remember which allowed origin actually called us (from Referer/Origin) so the
            // callback can bounce back to it — dev servers hop ports depending on what else is
            // running locally, so a single hardcoded Frontend:BaseUrl doesn't always match.
            var returnOrigin = ResolveCallerOrigin(ctx, config);
            if (returnOrigin is not null)
            {
                ctx.Response.Cookies.Append(ReturnOriginCookie, returnOrigin, new CookieOptions
                {
                    HttpOnly = true,
                    SameSite = SameSiteMode.Lax,
                    Secure = ctx.Request.IsHttps,
                    MaxAge = TimeSpan.FromMinutes(5),
                });
            }

            return Results.Redirect(discord.BuildAuthorizeUrl(state));
        });

        app.MapGet("/auth/discord/callback", async (
            HttpContext ctx,
            string? code,
            string? state,
            DiscordOAuthService discord,
            NpgsqlDataSource db,
            IConnectionMultiplexer redis,
            IConfiguration config,
            CancellationToken ct) =>
        {
            var expectedState = ctx.Request.Cookies[StateCookie];
            var returnOrigin = ctx.Request.Cookies[ReturnOriginCookie];
            ctx.Response.Cookies.Delete(StateCookie);
            ctx.Response.Cookies.Delete(ReturnOriginCookie);
            if (string.IsNullOrEmpty(code) || string.IsNullOrEmpty(state) || state != expectedState)
                return Results.BadRequest("Invalid OAuth state.");

            var discordUser = await discord.ExchangeCodeAsync(code, ct);

            const string upsertSql = """
                INSERT INTO users (id, discord_id, discord_username, avatar_url, created_at)
                VALUES (@id, @discordId, @discordUsername, @avatarUrl, NOW())
                ON CONFLICT (discord_id) DO UPDATE
                    SET discord_username = @discordUsername,
                        avatar_url = @avatarUrl
                RETURNING id
                """;
            await using var conn = await db.OpenConnectionAsync();
            var userId = await conn.ExecuteScalarAsync<Guid>(upsertSql, new
            {
                id = Guid.NewGuid(),
                discordId = discordUser.Id,
                discordUsername = discordUser.Username,
                avatarUrl = discordUser.AvatarUrl,
            });

            var sessionId = GenerateToken();
            await redis.GetDatabase().StringSetAsync($"session:{sessionId}", userId.ToString(), SessionTtl);

            ctx.Response.Cookies.Append(SessionCookie, sessionId, new CookieOptions
            {
                HttpOnly = true,
                SameSite = SameSiteMode.Lax,
                Secure = ctx.Request.IsHttps,
                MaxAge = SessionTtl,
            });

            // Re-validate even though we only ever set this cookie to an already-allowed
            // origin — never trust a redirect target sourced from client-supplied state.
            var frontendBaseUrl = IsAllowedOrigin(returnOrigin, config)
                ? returnOrigin
                : config["Frontend:BaseUrl"] ?? "http://localhost:5173";
            return Results.Redirect($"{frontendBaseUrl}/account");
        });

        app.MapGet("/auth/me", async (HttpContext ctx, NpgsqlDataSource db, IConnectionMultiplexer redis, IDataProtectionProvider dp) =>
        {
            var userId = await ResolveUserIdAsync(ctx, redis);
            if (userId is null) return Results.Unauthorized();

            const string userSql = "SELECT id, discord_username, avatar_url FROM users WHERE id = @userId";
            await using var conn = await db.OpenConnectionAsync();
            var user = await conn.QueryFirstOrDefaultAsync(userSql, new { userId });
            if (user is null) return Results.Unauthorized();

            const string tokensSql = """
                SELECT id, token_encrypted, player_code
                FROM user_tt2tokens
                WHERE user_id = @userId
                ORDER BY created_at
                """;
            var tokenRows = await conn.QueryAsync(tokensSql, new { userId });
            var tokens = tokenRows.Select(t => new
            {
                id = (Guid)t.id,
                preview = MaskToken((string)t.token_encrypted, dp),
                player_code = (string?)t.player_code,
            });

            return Results.Ok(new
            {
                id = (Guid)user.id,
                discord_username = (string)user.discord_username,
                avatar_url = (string?)user.avatar_url,
                tt2_tokens = tokens,
            });
        });

        app.MapPost("/auth/tokens", async (
            HttpContext ctx, AddTokenRequest body, NpgsqlDataSource db, IConnectionMultiplexer redis, IDataProtectionProvider dp) =>
        {
            var userId = await ResolveUserIdAsync(ctx, redis);
            if (userId is null) return Results.Unauthorized();
            if (string.IsNullOrWhiteSpace(body.Token)) return Results.BadRequest("Token must not be empty.");

            var tokenId = Guid.NewGuid();
            var encrypted = dp.CreateProtector(TokenProtectorPurpose).Protect(body.Token);

            const string insertSql = "INSERT INTO user_tt2tokens (id, user_id, token_encrypted) VALUES (@tokenId, @userId, @encrypted)";
            await using var conn = await db.OpenConnectionAsync();
            await conn.ExecuteAsync(insertSql, new { tokenId, userId, encrypted });

            await PushSyncRequestAsync(tokenId, body.Token, redis);

            return Results.Ok(new { id = tokenId, preview = MaskToken(encrypted, dp), player_code = (string?)null });
        });

        app.MapPost("/auth/tokens/{id:guid}/sync", async (
            HttpContext ctx, Guid id, NpgsqlDataSource db, IConnectionMultiplexer redis, IDataProtectionProvider dp) =>
        {
            var userId = await ResolveUserIdAsync(ctx, redis);
            if (userId is null) return Results.Unauthorized();

            const string sql = "SELECT token_encrypted FROM user_tt2tokens WHERE id = @id AND user_id = @userId";
            await using var conn = await db.OpenConnectionAsync();
            var encrypted = await conn.QueryFirstOrDefaultAsync<string?>(sql, new { id, userId });
            if (encrypted is null) return Results.NotFound();

            var plainToken = dp.CreateProtector(TokenProtectorPurpose).Unprotect(encrypted);
            var enqueued = await PushSyncRequestAsync(id, plainToken, redis);
            if (!enqueued)
                return Results.Json(new { message = "Sync already in progress or on cooldown, try again in a moment." }, statusCode: StatusCodes.Status429TooManyRequests);

            return Results.Accepted();
        });

        app.MapDelete("/auth/tokens/{id:guid}", async (HttpContext ctx, Guid id, NpgsqlDataSource db, IConnectionMultiplexer redis) =>
        {
            var userId = await ResolveUserIdAsync(ctx, redis);
            if (userId is null) return Results.Unauthorized();

            const string sql = "DELETE FROM user_tt2tokens WHERE id = @id AND user_id = @userId";
            await using var conn = await db.OpenConnectionAsync();
            await conn.ExecuteAsync(sql, new { id, userId });

            return Results.NoContent();
        });

        app.MapPost("/auth/logout", async (HttpContext ctx, IConnectionMultiplexer redis) =>
        {
            var sessionId = ctx.Request.Cookies[SessionCookie];
            if (!string.IsNullOrEmpty(sessionId))
                await redis.GetDatabase().KeyDeleteAsync($"session:{sessionId}");
            ctx.Response.Cookies.Delete(SessionCookie);
            return Results.NoContent();
        });
    }

    private static async Task<bool> PushSyncRequestAsync(Guid tokenId, string plainToken, IConnectionMultiplexer redis)
    {
        var db = redis.GetDatabase();

        // Atomic reserve: only proceed if no sync for this token is already cooling down
        // or in flight. SETNX-with-TTL means a second click/request within the window is
        // rejected outright instead of queuing up behind one apiconsumer hasn't handled yet.
        var reserved = await db.StringSetAsync($"sync_cooldown:{tokenId}", "1", SyncCooldown, When.NotExists);
        if (!reserved) return false;

        // GameHive's REST endpoints only accept calls from an "Application" that currently
        // holds a live socket.io connection (a plain HTTP client gets "Application not
        // connected!"). apiconsumer already holds that connection, so it does the actual
        // GameHive call — this just hands it the request and lets its result flow back
        // through the same api_event queue/PlayerDataHandler pipeline as any other event.
        var payload = JsonSerializer.Serialize(new { token_id = tokenId, player_token = plainToken });
        await db.ListLeftPushAsync("player_data_requests", payload);
        return true;
    }

    private static string? ResolveCallerOrigin(HttpContext ctx, IConfiguration config)
    {
        var source = ctx.Request.Headers.Referer.ToString();
        if (string.IsNullOrEmpty(source))
            source = ctx.Request.Headers.Origin.ToString();
        if (string.IsNullOrEmpty(source) || !Uri.TryCreate(source, UriKind.Absolute, out var uri))
            return null;

        var origin = uri.GetLeftPart(UriPartial.Authority);
        return IsAllowedOrigin(origin, config) ? origin : null;
    }

    private static bool IsAllowedOrigin(string? origin, IConfiguration config)
    {
        if (string.IsNullOrEmpty(origin)) return false;
        var allowed = config.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? ["http://localhost:5173"];
        return allowed.Any(o => string.Equals(o.TrimEnd('/'), origin.TrimEnd('/'), StringComparison.OrdinalIgnoreCase));
    }

    internal static async Task<Guid?> ResolveUserIdAsync(HttpContext ctx, IConnectionMultiplexer redis)
    {
        var sessionId = ctx.Request.Cookies[SessionCookie];
        if (string.IsNullOrEmpty(sessionId)) return null;

        var value = await redis.GetDatabase().StringGetAsync($"session:{sessionId}");
        return value.HasValue && Guid.TryParse(value.ToString(), out var userId) ? userId : null;
    }

    private static string? MaskToken(string? encrypted, IDataProtectionProvider dp)
    {
        if (string.IsNullOrEmpty(encrypted)) return null;
        try
        {
            var token = dp.CreateProtector(TokenProtectorPurpose).Unprotect(encrypted);
            return token.Length <= 4 ? "••••" : $"••••{token[^4..]}";
        }
        catch (CryptographicException)
        {
            return "••••";
        }
    }

    private static string GenerateToken() =>
        Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
            .Replace('+', '-').Replace('/', '_').TrimEnd('=');
}
