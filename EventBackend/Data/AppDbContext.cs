using EventBackend.Models;
using Microsoft.EntityFrameworkCore;

namespace EventBackend.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Venue> Venues => Set<Venue>();
    public DbSet<VenueBooking> VenueBookings => Set<VenueBooking>();
    public DbSet<Agenda> Agendas => Set<Agenda>();
    public DbSet<Participant> Participants => Set<Participant>();
    public DbSet<LiveQA> LiveQAs => Set<LiveQA>();
}
