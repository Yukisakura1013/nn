using EventBackend.Data;
using EventBackend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EventBackend.Controllers;

[ApiController]
[Route("api/participants")]
public class ParticipantsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetParticipants()
    {
        var participants = await db.Participants
            .OrderBy(participant => participant.Id)
            .Select(participant => new
            {
                participant.Id,
                participant.Name,
                participant.Email,
                participant.QrCode,
                participant.IsCheckedIn,
                participant.CheckedInAt
            })
            .ToListAsync();

        return Ok(participants);
    }

    [HttpPost]
    public async Task<IActionResult> CreateParticipant([FromBody] CreateParticipantRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest(new { message = "請填寫參與者姓名。" });
        }

        var participant = new Participant
        {
            Name = request.Name.Trim(),
            Email = request.Email?.Trim() ?? string.Empty,
            QrCode = $"EVENT-{Guid.NewGuid():N}"
        };
        db.Participants.Add(participant);
        await db.SaveChangesAsync();

        return Created($"/api/participants/{participant.Id}", new
        {
            participant.Id,
            participant.Name,
            participant.Email,
            participant.QrCode,
            participant.IsCheckedIn,
            participant.CheckedInAt
        });
    }
}

public record CreateParticipantRequest(string Name, string? Email);
