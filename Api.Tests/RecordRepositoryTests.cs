using Api.Data;
using Api.Models;
using Microsoft.EntityFrameworkCore;
using Xunit;
using Record = Api.Models.Record;

namespace Api.Tests;

/// <summary>Repository tests run against the EF Core InMemory provider (no SQL Server needed).</summary>
public class RecordRepositoryTests
{
    private static AppDbContext NewContext() =>
        new(new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);

    [Fact]
    public async Task Create_AssignsId_AndSetsCreatedAt()
    {
        using var db = NewContext();
        var id = await new RecordRepository(db).CreateAsync(new Record { Title = "Maths" });
        var saved = await db.Records.FindAsync(id);
        Assert.NotNull(saved);
        Assert.True(saved!.CreatedAt > DateTime.UtcNow.AddMinutes(-1));
    }

    [Fact]
    public async Task Update_ChangesFields_ReturnsTrue()
    {
        using var db = NewContext();
        var repo = new RecordRepository(db);
        var id = await repo.CreateAsync(new Record { Title = "Old" });
        Assert.True(await repo.UpdateAsync(new Record { Id = id, Title = "New", Description = "d" }));
        Assert.Equal("New", (await repo.GetByIdAsync(id))!.Title);
    }

    [Fact]
    public async Task Update_Missing_ReturnsFalse()
    {
        using var db = NewContext();
        Assert.False(await new RecordRepository(db).UpdateAsync(new Record { Id = 42, Title = "x" }));
    }

    [Fact]
    public async Task Delete_Existing_RemovesRow()
    {
        using var db = NewContext();
        var repo = new RecordRepository(db);
        var id = await repo.CreateAsync(new Record { Title = "Temp" });
        Assert.True(await repo.DeleteAsync(id));
        Assert.Null(await repo.GetByIdAsync(id));
    }

    [Fact]
    public async Task GetAll_ReturnsOrderedById()
    {
        using var db = NewContext();
        var repo = new RecordRepository(db);
        await repo.CreateAsync(new Record { Title = "A" });
        await repo.CreateAsync(new Record { Title = "B" });
        var all = (await repo.GetAllAsync()).ToList(); // includes seeded rows
        var ids = all.Select(r => r.Id).ToList();
        Assert.Equal(ids.OrderBy(i => i), ids);
        Assert.Contains(all, r => r.Title == "A");
        Assert.Contains(all, r => r.Title == "B");
    }
}
