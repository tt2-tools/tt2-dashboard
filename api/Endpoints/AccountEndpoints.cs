using Dapper;
using Npgsql;
using StackExchange.Redis;

namespace api.Endpoints;

public static class AccountEndpoints
{
    public static void MapAccountEndpoints(this WebApplication app)
    {
        app.MapGet("/account/clans", async (HttpContext ctx, NpgsqlDataSource db, IConnectionMultiplexer redis) =>
        {
            var userId = await AuthEndpoints.ResolveUserIdAsync(ctx, redis);
            if (userId is null) return Results.Unauthorized();

            const string sql = """
                SELECT DISTINCT p.clan_code, c.name AS clan_name, p.player_code, p.name AS player_name
                FROM user_tt2tokens t
                JOIN players p ON p.player_code = t.player_code
                JOIN clans c ON c.clan_code = p.clan_code
                WHERE t.user_id = @userId
                ORDER BY p.clan_code
                """;
            await using var conn = await db.OpenConnectionAsync();
            var clans = await conn.QueryAsync(sql, new { userId });
            return Results.Ok(clans);
        });
    }
}
