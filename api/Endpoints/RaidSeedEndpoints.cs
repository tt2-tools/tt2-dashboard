using api.Services;

namespace api.Endpoints;

public static class RaidSeedEndpoints
{
    public static void MapRaidSeedEndpoints(this WebApplication app)
    {
        app.MapGet("/seed/meta", async (RaidSeedService svc, CancellationToken ct) =>
            Forward(await svc.GetMetaAsync(ct)));

        app.MapGet("/seed/raids", async (RaidSeedService svc, CancellationToken ct) =>
            Forward(await svc.GetRaidsAsync(ct)));

        app.MapGet("/seed/raids/{tier:int}/{level:int}", async (RaidSeedService svc, int tier, int level, CancellationToken ct) =>
            Forward(await svc.GetRaidAsync(tier, level, ct)));
    }

    private static IResult Forward(SeedResponse response) =>
        Results.Content(response.Body, response.ContentType, statusCode: response.StatusCode);
}
