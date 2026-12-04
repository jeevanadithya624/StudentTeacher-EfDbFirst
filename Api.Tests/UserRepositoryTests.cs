using Api.Data;
using Api.Models;
using Api.Services;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Api.Tests;

/// <summary>User repository tests use the EF Core InMemory provider, never the real SQL Server.</summary>
public class UserRepositoryTests
{
    private static AppDbContext NewContext() =>
        new(new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);

    private static User NewUser(string email = "a@test.com") => new()
    {
        Name = "A", Dob = new DateOnly(2004, 1, 1), Designation = "Student",
        Email = email, PasswordHash = PasswordHasher.Hash("secret123")
    };

    [Fact]
    public async Task Create_ReturnsGeneratedId_AndPersistsDateOnly()
    {
        using var db = NewContext();
        var id = await new UserRepository(db).CreateAsync(NewUser());
        var saved = await db.Users.FindAsync(id);
        Assert.NotNull(saved);
        Assert.Equal(new DateOnly(2004, 1, 1), saved!.Dob);
    }

    [Fact]
    public async Task GetByEmail_Existing_ReturnsUser()
    {
        using var db = NewContext();
        var repo = new UserRepository(db);
        await repo.CreateAsync(NewUser("find@test.com"));
        var found = await repo.GetByEmailAsync("find@test.com");
        Assert.NotNull(found);
        Assert.Equal("find@test.com", found!.Email);
    }

    [Fact]
    public async Task GetByEmail_Missing_ReturnsNull()
    {
        using var db = NewContext();
        Assert.Null(await new UserRepository(db).GetByEmailAsync("none@test.com"));
    }

    [Fact]
    public async Task StoredPassword_IsHashed_AndVerifies()
    {
        using var db = NewContext();
        var repo = new UserRepository(db);
        await repo.CreateAsync(NewUser("h@test.com"));
        var saved = await repo.GetByEmailAsync("h@test.com");
        Assert.NotEqual("secret123", saved!.PasswordHash);
        Assert.True(PasswordHasher.Verify("secret123", saved.PasswordHash));
        Assert.False(PasswordHasher.Verify("wrong", saved.PasswordHash));
    }
}
