using EventBackend.Models;
using Microsoft.EntityFrameworkCore;

namespace EventBackend.Data;

public static class DbInitializer
{
    public static async Task InitializeAsync(AppDbContext db)
    {
        await db.Database.EnsureCreatedAsync();
        if (await db.Venues.AnyAsync())
        {
            return;
        }

        var venues = new[]
        {
            new Venue
            {
                Name = "台北市立第二殯儀館-景仰樓",
                Location = "台北市大安區",
                Description = "景仰樓主會場"
            },
            new Venue
            {
                Name = "晶宴會館-民生館",
                Location = "台北市松山區",
                Description = "民生館宴會廳"
            }
        };
        db.Venues.AddRange(venues);
        await db.SaveChangesAsync();

        var tomorrow = DateTime.Today.AddDays(1);
        db.VenueBookings.AddRange(
            new VenueBooking
            {
                VenueId = venues[0].Id,
                ActivityName = "生命故事分享會",
                StartTime = tomorrow.AddHours(13),
                EndTime = tomorrow.AddHours(15)
            },
            new VenueBooking
            {
                VenueId = venues[1].Id,
                ActivityName = "春季婚宴",
                StartTime = tomorrow.AddHours(18),
                EndTime = tomorrow.AddHours(21)
            });

        db.Agendas.AddRange(
            new Agenda
            {
                Title = "開幕與來賓報到",
                Description = "歡迎來賓入場，領取活動資料。",
                VenueId = venues[0].Id,
                StartTime = tomorrow.AddHours(9),
                EndTime = tomorrow.AddHours(10)
            },
            new Agenda
            {
                Title = "主題分享：記憶與傳承",
                Description = "邀請講者分享生命故事與文化傳承。",
                VenueId = venues[0].Id,
                StartTime = tomorrow.AddHours(10),
                EndTime = tomorrow.AddHours(11)
            });
        db.VenueBookings.AddRange(
            new VenueBooking
            {
                VenueId = venues[0].Id,
                ActivityName = "開幕與來賓報到",
                StartTime = tomorrow.AddHours(9),
                EndTime = tomorrow.AddHours(10)
            },
            new VenueBooking
            {
                VenueId = venues[0].Id,
                ActivityName = "主題分享：記憶與傳承",
                StartTime = tomorrow.AddHours(10),
                EndTime = tomorrow.AddHours(11)
            });

        db.Participants.AddRange(
            new Participant
            {
                Name = "林怡君",
                Email = "yijun@example.com",
                QrCode = "EVENT-GUEST-001"
            },
            new Participant
            {
                Name = "陳柏宇",
                Email = "boyu@example.com",
                QrCode = "EVENT-GUEST-002"
            });

        db.LiveQAs.AddRange(
            new LiveQA
            {
                Name = "匿名來賓",
                Question = "活動現場是否有無障礙座位？",
                CreatedAt = DateTime.Now.AddMinutes(-12),
                IsApproved = true
            },
            new LiveQA
            {
                Name = "王小姐",
                Question = "分享會結束後可以和講者交流嗎？",
                CreatedAt = DateTime.Now.AddMinutes(-5),
                IsApproved = false
            });

        await db.SaveChangesAsync();
    }
}
