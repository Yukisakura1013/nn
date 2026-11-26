using EventBackend.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EventBackend.Controllers;

[ApiController]
[Route("api/venues")]
public class VenuesController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetVenues()
    {
        var venues = await db.Venues
            .OrderBy(venue => venue.Id)
            .Select(venue => new
            {
                venue.Id,
                venue.Name,
                venue.Location,
                venue.Description
            })
            .ToListAsync();

        return Ok(venues);
    }

    [HttpPost("check-conflict")]
    public async Task<IActionResult> CheckConflict([FromBody] ConflictCheckRequest request)
    {
        if (request.StartTime >= request.EndTime)
        {
            return BadRequest(new { message = "結束時間必須晚於開始時間。" });
        }

        var venue = await db.Venues.FindAsync(request.VenueId);
        if (venue is null)
        {
            return NotFound(new { message = "找不到指定場地。" });
        }

        var conflicts = await db.VenueBookings
            .Where(booking =>
                booking.VenueId == request.VenueId &&
                booking.StartTime < request.EndTime &&
                booking.EndTime > request.StartTime)
            .OrderBy(booking => booking.StartTime)
            .Select(booking => new
            {
                booking.Id,
                booking.ActivityName,
                booking.StartTime,
                booking.EndTime
            })
            .ToListAsync();

        return Ok(new
        {
            hasConflict = conflicts.Count > 0,
            venueName = venue.Name,
            conflicts
        });
    }
}

public record ConflictCheckRequest(int VenueId, DateTime StartTime, DateTime EndTime);
