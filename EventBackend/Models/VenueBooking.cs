namespace EventBackend.Models;

public class VenueBooking
{
    public int Id { get; set; }
    public int VenueId { get; set; }
    public string ActivityName { get; set; } = string.Empty;
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
}
