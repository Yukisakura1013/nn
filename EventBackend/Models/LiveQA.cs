namespace EventBackend.Models;

public class LiveQA
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Question { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public bool IsApproved { get; set; }
}
