using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;

namespace Api.Models;

// Validation lives outside the scaffolded Record.cs, so re-scaffolding keeps it.
[ModelMetadataType(typeof(RecordMetadata))]
public partial class Record
{
}

public class RecordMetadata
{
    [Required, StringLength(200)]
    public string Title { get; set; } = null!;

    [StringLength(1000)]
    public string? Description { get; set; }
}
