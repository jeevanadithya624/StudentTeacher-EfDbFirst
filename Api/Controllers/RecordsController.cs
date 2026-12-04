using Api.Data;
using Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize] // Students and Teachers can read
public class RecordsController : ControllerBase
{
    private readonly IRecordRepository _repo;
    private readonly ILogger<RecordsController> _logger;

    public RecordsController(IRecordRepository repo, ILogger<RecordsController> logger)
    {
        _repo = repo;
        _logger = logger;
    }

    private IActionResult DbError(Exception ex)
    {
        _logger.LogError(ex, "Database error");
        return StatusCode(500, new { message = "A database error occurred." });
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        try { return Ok((await _repo.GetAllAsync()).Select(RecordResponse.From)); }
        catch (Exception ex) when (ex is SqlException or DbUpdateException) { return DbError(ex); }
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        if (id <= 0) return BadRequest(new { message = "Id must be positive." });
        try
        {
            var record = await _repo.GetByIdAsync(id);
            return record is null ? NotFound() : Ok(RecordResponse.From(record));
        }
        catch (Exception ex) when (ex is SqlException or DbUpdateException) { return DbError(ex); }
    }

    [HttpPost]
    [Authorize(Roles = "Teacher")]
    public async Task<IActionResult> Create([FromBody] RecordRequest? request)
    {
        if (request is null || string.IsNullOrWhiteSpace(request.Title))
            return BadRequest(new { message = "Title is required." });
        try
        {
            var record = new Record { Title = request.Title, Description = request.Description };
            record.Id = await _repo.CreateAsync(record);
            return CreatedAtAction(nameof(GetById), new { id = record.Id }, RecordResponse.From(record));
        }
        catch (Exception ex) when (ex is SqlException or DbUpdateException) { return DbError(ex); }
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Teacher")]
    public async Task<IActionResult> Update(int id, [FromBody] RecordRequest? request)
    {
        if (id <= 0 || request is null || string.IsNullOrWhiteSpace(request.Title))
            return BadRequest(new { message = "Invalid id or record." });
        try
        {
            var record = new Record { Id = id, Title = request.Title, Description = request.Description };
            return await _repo.UpdateAsync(record) ? NoContent() : NotFound();
        }
        catch (Exception ex) when (ex is SqlException or DbUpdateException) { return DbError(ex); }
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Teacher")]
    public async Task<IActionResult> Delete(int id)
    {
        if (id <= 0) return BadRequest(new { message = "Id must be positive." });
        try { return await _repo.DeleteAsync(id) ? NoContent() : NotFound(); }
        catch (Exception ex) when (ex is SqlException or DbUpdateException) { return DbError(ex); }
    }
}
