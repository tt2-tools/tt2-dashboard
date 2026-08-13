using System.Net.Http.Headers;
using System.Text.Json;

namespace api.Services;

public sealed record DiscordUser(string Id, string Username, string? AvatarUrl);

public class DiscordOAuthService(HttpClient http, IConfiguration config)
{
    public string BuildAuthorizeUrl(string state)
    {
        var clientId = Uri.EscapeDataString(RequireConfig("Discord:ClientId"));
        var redirectUri = Uri.EscapeDataString(RequireConfig("Discord:RedirectUri"));
        var encodedState = Uri.EscapeDataString(state);
        return $"https://discord.com/api/oauth2/authorize?client_id={clientId}&redirect_uri={redirectUri}" +
               $"&response_type=code&scope=identify&state={encodedState}";
    }

    public async Task<DiscordUser> ExchangeCodeAsync(string code, CancellationToken ct)
    {
        using var tokenRequest = new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["client_id"] = RequireConfig("Discord:ClientId"),
            ["client_secret"] = RequireConfig("Discord:ClientSecret"),
            ["grant_type"] = "authorization_code",
            ["code"] = code,
            ["redirect_uri"] = RequireConfig("Discord:RedirectUri"),
        });

        var tokenResponse = await http.PostAsync("https://discord.com/api/oauth2/token", tokenRequest, ct);
        tokenResponse.EnsureSuccessStatusCode();
        using var tokenDoc = JsonDocument.Parse(await tokenResponse.Content.ReadAsStringAsync(ct));
        var accessToken = tokenDoc.RootElement.GetProperty("access_token").GetString()!;

        using var userRequest = new HttpRequestMessage(HttpMethod.Get, "https://discord.com/api/users/@me");
        userRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        var userResponse = await http.SendAsync(userRequest, ct);
        userResponse.EnsureSuccessStatusCode();
        using var userDoc = JsonDocument.Parse(await userResponse.Content.ReadAsStringAsync(ct));
        var root = userDoc.RootElement;

        var id = root.GetProperty("id").GetString()!;
        var username = root.GetProperty("username").GetString()!;
        var avatarHash = root.TryGetProperty("avatar", out var avatarProp) ? avatarProp.GetString() : null;
        var avatarUrl = avatarHash is null ? null : $"https://cdn.discordapp.com/avatars/{id}/{avatarHash}.png";

        return new DiscordUser(id, username, avatarUrl);
    }

    private string RequireConfig(string key) =>
        config[key] ?? throw new InvalidOperationException($"{key} must be configured.");
}
