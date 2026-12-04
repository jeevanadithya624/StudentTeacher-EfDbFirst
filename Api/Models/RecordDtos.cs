using System.ComponentModel.DataAnnotations;

namespace Api.Models;

// API contract for records. Kept separate from the scaffolded entity, so re-scaffolding
// or schema changes never leak into the public API. JSON shape is unchanged:
// { id, title, description, createdAt }.
public class RecordRequest
{
    [Required, StringLength(200)]
    public string Title { get; set; } = string.Empty;

    [StringLength(1000)]
    public string? Description { get; set; }
}

public record RecordResponse(int Id, string Title, string? Description, DateTime CreatedAt)
{
    public static RecordResponse From(Record r) => new(r.Id, r.Title, r.Description, r.CreatedAt);
}
