using System.Net.Http.Headers;
using Microsoft.Extensions.Caching.Memory;

namespace api.Services;

public sealed record SeedResponse(int StatusCode, string Body, string ContentType);

public class RaidSeedService
{
    // /seed/raids returns the entire raid seed file and only changes ~weekly upstream,
    // so it's cached to avoid re-fetching the whole thing on every page load.
    private const string RaidsCacheKey = "seed:raids";
    private static readonly TimeSpan RaidsCacheTtl = TimeSpan.FromHours(24);

    private readonly HttpClient _http;
    private readonly IMemoryCache _cache;

    public RaidSeedService(HttpClient http, IMemoryCache cache, IConfiguration config)
    {
        _http = http;
        _cache = cache;
        var token = config["SeedApi:Token"]
            ?? throw new InvalidOperationException("SeedApi:Token must be configured.");
        _http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
    }

    public Task<SeedResponse> GetMetaAsync(CancellationToken ct) =>
        FetchAsync("/seed/meta", ct);

    public async Task<SeedResponse> GetRaidsAsync(CancellationToken ct)
    {
        if (_cache.TryGetValue(RaidsCacheKey, out SeedResponse? cached))
            return cached!;

        var response = await FetchAsync("/seed/raids", ct);
        if (response.StatusCode is >= 200 and < 300)
            _cache.Set(RaidsCacheKey, response, RaidsCacheTtl);
        return response;
    }

    public Task<SeedResponse> GetRaidAsync(int tier, int level, CancellationToken ct) =>
        FetchAsync($"/seed/raids/{tier}/{level}", ct);

    private async Task<SeedResponse> FetchAsync(string path, CancellationToken ct)
    {
        var response = await _http.GetAsync(path, ct);
        var body = await response.Content.ReadAsStringAsync(ct);
        var contentType = response.Content.Headers.ContentType?.ToString() ?? "application/json";
        return new SeedResponse((int)response.StatusCode, body, contentType);
    }
}
