using Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Api.Data;

public interface IRecordRepository
{
    Task<IEnumerable<Record>> GetAllAsync();
    Task<Record?> GetByIdAsync(int id);
    Task<int> CreateAsync(Record record);
    Task<bool> UpdateAsync(Record record);
    Task<bool> DeleteAsync(int id);
}

public interface IUserRepository
{
    Task<User?> GetByEmailAsync(string email);
    Task<int> CreateAsync(User user);
}

/// <summary>EF Core implementation. Controllers depend on the interface, so tests mock it.</summary>
public class RecordRepository : IRecordRepository
{
    private readonly AppDbContext _db;
    public RecordRepository(AppDbContext db) => _db = db;

    public async Task<IEnumerable<Record>> GetAllAsync() =>
        await _db.Records.AsNoTracking().OrderBy(r => r.Id).ToListAsync();

    public Task<Record?> GetByIdAsync(int id) =>
        _db.Records.AsNoTracking().FirstOrDefaultAsync(r => r.Id == id);

    public async Task<int> CreateAsync(Record record)
    {
        record.Id = 0;
        record.CreatedAt = DateTime.UtcNow;
        _db.Records.Add(record);
        await _db.SaveChangesAsync();
        return record.Id;
    }

    public async Task<bool> UpdateAsync(Record record)
    {
        var existing = await _db.Records.FindAsync(record.Id);
        if (existing is null) return false;
        existing.Title = record.Title;
        existing.Description = record.Description;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var existing = await _db.Records.FindAsync(id);
        if (existing is null) return false;
        _db.Records.Remove(existing);
        await _db.SaveChangesAsync();
        return true;
    }
}

public class UserRepository : IUserRepository
{
    private readonly AppDbContext _db;
    public UserRepository(AppDbContext db) => _db = db;

    public Task<User?> GetByEmailAsync(string email) =>
        _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Email == email);

    public async Task<int> CreateAsync(User user)
    {
        _db.Users.Add(user);
        await _db.SaveChangesAsync();
        return user.Id;
    }
}
