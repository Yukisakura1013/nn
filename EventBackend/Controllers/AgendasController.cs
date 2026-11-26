using EventBackend.Data;
using EventBackend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EventBackend.Controllers;

[ApiController]
[Route("api/agendas")]
public class AgendasController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAgendas()
    {
        var agendas = await db.Agendas
            .Join(db.Venues, agenda => agenda.VenueId, venue => venue.Id,
                (agenda, venue) => new
                {
                    agenda.Id,
                    agenda.Title,
                    agenda.Description,
                    agenda.VenueId,
                    venueName = venue.Name,
                    agenda.StartTime,
                    agenda.EndTime
                })
            .OrderBy(agenda => agenda.StartTime)
            .ToListAsync();

        return Ok(agendas);
    }

    [HttpPost]
    public async Task<IActionResult> CreateAgenda([FromBody] CreateAgendaRequest request)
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

        var hasConflict = await db.VenueBookings.AnyAsync(booking =>
            booking.VenueId == request.VenueId &&
            booking.StartTime < request.EndTime &&
            booking.EndTime > request.StartTime);
        if (hasConflict)
        {
            return Conflict(new { message = "此時段已有場地預約，請重新選擇時間。" });
        }

        var agenda = new Agenda
        {
            Title = request.Title.Trim(),
            Description = request.Description?.Trim() ?? string.Empty,
            VenueId = request.VenueId,
            StartTime = request.StartTime,
            EndTime = request.EndTime
        };
        db.Agendas.Add(agenda);
        db.VenueBookings.Add(new VenueBooking
        {
            VenueId = request.VenueId,
            ActivityName = agenda.Title,
            StartTime = request.StartTime,
            EndTime = request.EndTime
        });
        await db.SaveChangesAsync();

        return Created($"/api/agendas/{agenda.Id}", new
        {
            agenda.Id,
            agenda.Title,
            agenda.Description,
            agenda.VenueId,
            venueName = venue.Name,
            agenda.StartTime,
            agenda.EndTime
        });
    }
}

public record CreateAgendaRequest(
    string Title,
    string? Description,
    int VenueId,
    DateTime StartTime,
    DateTime EndTime);
