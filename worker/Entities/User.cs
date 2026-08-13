namespace worker.Entities;

public class User
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string DiscordId { get; set; } = "";
    public string DiscordUsername { get; set; } = "";
    public string? AvatarUrl { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<UserTt2Token> Tt2Tokens { get; set; } = [];
}
