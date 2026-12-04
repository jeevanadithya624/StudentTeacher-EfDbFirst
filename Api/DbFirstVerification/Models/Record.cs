using System;
using System.Collections.Generic;

namespace Api.DbFirstVerification.Models;

public partial class Record
{
    public int Id { get; set; }

    public string Title { get; set; } = null!;

    public string? Description { get; set; }

    public DateTime CreatedAt { get; set; }
}
