namespace EventBackend.Models;

public class Agenda
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int VenueId { get; set; }
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
}
