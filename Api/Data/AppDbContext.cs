using Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Api.Data;

/// <summary>EF Core Code First context: models -> schema via migrations.</summary>
public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Record> Records => Set<Record>();
    public DbSet<User> Users => Set<User>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        // Fluent API: constraints and indexes
        b.Entity<User>(e =>
        {
            e.HasIndex(u => u.Email).IsUnique();
            e.Property(u => u.Dob).HasColumnType("date");
            e.ToTable(t => t.HasCheckConstraint("CK_Users_Designation", "[Designation] IN ('Teacher','Student')"));
        });

        b.Entity<Record>(e =>
        {
            e.Property(r => r.Title).IsRequired().HasMaxLength(200);
        });

        // Seed data (applied by the migration).
        // Seed logins: teacher@test.com / Teacher@123, student@test.com / Student@123
        b.Entity<User>().HasData(
            new User { Id = 1, Name = "Demo Teacher", Dob = new DateTime(1985, 6, 15), Designation = "Teacher",
                       Email = "teacher@test.com", PasswordHash = "AQIDBAUGBwgJCgsMDQ4PEA==.6iJ2PFDqK3a3g8He45KX29mjdejp8JWsWXkpkKBMKPs=" },
            new User { Id = 2, Name = "Demo Student", Dob = new DateTime(2004, 3, 10), Designation = "Student",
                       Email = "student@test.com", PasswordHash = "ERITFBUWFxgZGhscHR4fIA==.AZq0CpNa3hXb2trC+9/yC/9S+lzgDecbtXc4Fmht4ik=" });

        var seeded = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        b.Entity<Record>().HasData(
            new Record { Id = 1, Title = "Algebra", Description = "Equations and functions", CreatedAt = seeded },
            new Record { Id = 2, Title = "Physics", Description = "Mechanics and motion", CreatedAt = seeded },
            new Record { Id = 3, Title = "Data Structures", Description = "Arrays, lists and trees", CreatedAt = seeded });
    }
}
