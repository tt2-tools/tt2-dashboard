using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;

namespace worker.Handlers;

public class PlayerDataHandler(ILogger<PlayerDataHandler> logger, IDbContextFactory<AppDbContext> dbFactory) : IEventHandler
{
    public string EventName => "player_data";

    public async Task HandleAsync(JsonElement data, CancellationToken ct)
    {
        var envelope = data.Deserialize<PlayerDataEnvelope>();
        var player = envelope?.Player.Deserialize<PlayerDataPlayer>();
        if (player is null || string.IsNullOrEmpty(player.PlayerCode) || string.IsNullOrEmpty(player.ClanCode))
        {
            var errorMessage = envelope?.Player.TryGetProperty("_error", out var error) == true
                ? error.GetProperty("message").GetString()
                : null;
            logger.LogWarning("Skipped player_data event for token {TokenId}: {Reason}",
                envelope?.TokenId, errorMessage ?? "missing player_code or clan_code");
            return;
        }

        await using var db = await dbFactory.CreateDbContextAsync(ct);

        await db.Database.ExecuteSqlAsync(
            $"INSERT INTO clans (clan_code, name) VALUES ({player.ClanCode}, {player.ClanName}) ON CONFLICT (clan_code) DO UPDATE SET name = EXCLUDED.name", ct);

        await db.Database.ExecuteSqlAsync(
            $"INSERT INTO players (player_code, clan_code, name) VALUES ({player.PlayerCode}, {player.ClanCode}, {player.Name}) ON CONFLICT (player_code) DO UPDATE SET name = EXCLUDED.name, clan_code = EXCLUDED.clan_code", ct);

        foreach (var card in player.Cards ?? [])
        {
            await db.Database.ExecuteSqlAsync(
                $"INSERT INTO player_card_levels (player_code, card_id, level, updated_at) VALUES ({player.PlayerCode}, {card.SkillName}, {card.Level}, NOW()) ON CONFLICT (player_code, card_id) DO UPDATE SET level = EXCLUDED.level, updated_at = NOW()", ct);
        }

        if (envelope!.TokenId is { } tokenId)
        {
            await db.Database.ExecuteSqlAsync(
                $"UPDATE user_tt2tokens SET player_code = {player.PlayerCode} WHERE id = {tokenId}", ct);
        }

        logger.LogInformation("Synced player data for {PlayerCode} (clan {ClanCode})", player.PlayerCode, player.ClanCode);
    }
}

file record PlayerDataEnvelope(
    [property: JsonPropertyName("token_id")] Guid? TokenId,
    [property: JsonPropertyName("player")] JsonElement Player
);

file record PlayerDataPlayer(
    [property: JsonPropertyName("player_code")] string PlayerCode,
    [property: JsonPropertyName("name")] string Name,
    [property: JsonPropertyName("clan_code")] string? ClanCode,
    [property: JsonPropertyName("clan_name")] string? ClanName,
    [property: JsonPropertyName("cards")] List<PlayerDataCard>? Cards
);

file record PlayerDataCard(
    [property: JsonPropertyName("skill_name")] string SkillName,
    [property: JsonPropertyName("level")] int Level
);
