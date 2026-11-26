using EventBackend.Data;
using EventBackend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EventBackend.Controllers;

[ApiController]
[Route("api/liveqa")]
public class LiveQAController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetQuestions([FromQuery] bool? approved)
    {
        var query = db.LiveQAs.AsQueryable();
        if (approved.HasValue)
        {
            query = query.Where(question => question.IsApproved == approved.Value);
        }

        var questions = await query
            .OrderByDescending(question => question.CreatedAt)
            .Select(question => new
            {
                question.Id,
                question.Name,
                question.Question,
                question.CreatedAt,
                question.IsApproved
            })
            .ToListAsync();

        return Ok(questions);
    }

    [HttpPost]
    public async Task<IActionResult> CreateQuestion([FromBody] CreateQuestionRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Question))
        {
            return BadRequest(new { message = "請輸入提問內容。" });
        }

        var question = new LiveQA
        {
            Name = string.IsNullOrWhiteSpace(request.Name) ? "匿名來賓" : request.Name.Trim(),
            Question = request.Question.Trim(),
            CreatedAt = DateTime.Now
        };
        db.LiveQAs.Add(question);
        await db.SaveChangesAsync();

        return Created($"/api/liveqa/{question.Id}", new
        {
            question.Id,
            question.Name,
            question.Question,
            question.CreatedAt,
            question.IsApproved
        });
    }

    [HttpPatch("{id:int}/review")]
    public async Task<IActionResult> ReviewQuestion(int id, [FromBody] ReviewQuestionRequest request)
    {
        var question = await db.LiveQAs.FindAsync(id);
        if (question is null)
        {
            return NotFound(new { message = "找不到指定提問。" });
        }

        question.IsApproved = request.IsApproved;
        await db.SaveChangesAsync();
        return Ok(new { question.Id, question.IsApproved });
    }
}

public record CreateQuestionRequest(string? Name, string Question);
public record ReviewQuestionRequest(bool IsApproved);
