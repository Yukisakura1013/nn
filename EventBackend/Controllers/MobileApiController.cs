using EventBackend.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EventBackend.Controllers;

[ApiController]
[Route("api/mobile")]
public class MobileApiController(AppDbContext db) : ControllerBase
{
    [HttpGet("schedule")]
    public async Task<IActionResult> GetSchedule()
    {
        var schedule = await db.Agendas
            .Join(db.Venues, agenda => agenda.VenueId, venue => venue.Id,
                (agenda, venue) => new
                {
                    agenda.Id,
                    agenda.Title,
                    agenda.Description,
                    agenda.StartTime,
                    agenda.EndTime,
                    venueName = venue.Name,
                    venueLocation = venue.Location
                })
            .OrderBy(agenda => agenda.StartTime)
            .ToListAsync();

        return Ok(schedule);
    }

    [HttpPost("checkin")]
    public async Task<IActionResult> CheckIn([FromBody] CheckInRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.QrCode))
        {
            return BadRequest(new { message = "請提供有效的 QR Code。" });
        }

        var participant = await db.Participants
            .FirstOrDefaultAsync(item => item.QrCode == request.QrCode);
        if (participant is null)
        {
            return NotFound(new { message = "找不到此 QR Code 對應的參與者。" });
        }

        if (!participant.IsCheckedIn)
        {
            participant.IsCheckedIn = true;
            participant.CheckedInAt = DateTime.Now;
            await db.SaveChangesAsync();
        }

        return Ok(new
        {
            participant.Id,
            participant.Name,
            participant.QrCode,
            participant.IsCheckedIn,
            participant.CheckedInAt
        });
    }
}

public record CheckInRequest(string QrCode);
