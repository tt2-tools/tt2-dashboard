using api.Endpoints;
using api.Services;
using Microsoft.AspNetCore.DataProtection;
using Npgsql;
using StackExchange.Redis;

var builder = WebApplication.CreateBuilder(args);

const string FrontendCorsPolicy = "Frontend";
builder.Services.AddCors(options =>
{
    options.AddPolicy(FrontendCorsPolicy, policy =>
        policy.WithOrigins(builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
                ?? ["http://localhost:5173"])
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials());
});

builder.Services.AddDataProtection()
    .SetApplicationName("tt2-api")
    .PersistKeysToFileSystem(new DirectoryInfo(
        builder.Configuration["DataProtection:KeysPath"] ?? Path.Combine(AppContext.BaseDirectory, "keys")));

builder.Services.AddHttpClient<DiscordOAuthService>();

builder.Services.AddSingleton<IConnectionMultiplexer>(_ =>
    ConnectionMultiplexer.Connect($"{builder.Configuration["Redis:Host"]}:6379"));

builder.Services.AddSingleton(_ =>
    NpgsqlDataSource.Create(builder.Configuration["Postgres:ConnectionString"]!));

builder.Services.AddSingleton<LiveEventBroadcaster>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<LiveEventBroadcaster>());

builder.Services.AddMemoryCache();
builder.Services.AddHttpClient<RaidSeedService>(client =>
    client.BaseAddress = new Uri(builder.Configuration["SeedApi:BaseUrl"]!));

var app = builder.Build();

app.UseCors(FrontendCorsPolicy);

app.MapRaidEndpoints();
app.MapPlayerEndpoints();
app.MapSseEndpoints();
app.MapRaidSeedEndpoints();
app.MapAuthEndpoints();
app.MapAccountEndpoints();

app.Run();
