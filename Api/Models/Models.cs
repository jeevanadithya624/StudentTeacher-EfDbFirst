using System.ComponentModel.DataAnnotations;

namespace Api.Models;

public class Record
{
    public int Id { get; set; }
    [Required, StringLength(200)] public string Title { get; set; } = string.Empty;
    [StringLength(1000)] public string? Description { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class User
{
    public int Id { get; set; }
    [Required, StringLength(100)] public string Name { get; set; } = string.Empty;
    public DateTime Dob { get; set; }
    [Required, StringLength(20)] public string Designation { get; set; } = string.Empty; // Teacher | Student
    [Required, StringLength(200)] public string Email { get; set; } = string.Empty;
    [Required] public string PasswordHash { get; set; } = string.Empty;
}

public class RegisterRequest
{
    [Required] public string Name { get; set; } = string.Empty;
    [Required] public DateTime Dob { get; set; }
    [Required] public string Designation { get; set; } = string.Empty;
    [Required, EmailAddress] public string Email { get; set; } = string.Empty;
    [Required, MinLength(6)] public string Password { get; set; } = string.Empty;
}

public class LoginRequest
{
    [Required, EmailAddress] public string Email { get; set; } = string.Empty;
    [Required] public string Password { get; set; } = string.Empty;
}
