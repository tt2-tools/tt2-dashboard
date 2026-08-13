namespace worker.Entities;

public class UserTt2Token
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string TokenEncrypted { get; set; } = "";
    public string? PlayerCode { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public User User { get; set; } = null!;
}
