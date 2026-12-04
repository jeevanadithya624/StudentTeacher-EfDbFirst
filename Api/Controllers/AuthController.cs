using Api.Data;
using Api.Models;
using Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private static readonly string[] Roles = { "Teacher", "Student" };
    private readonly IUserRepository _users;
    private readonly ITokenService _tokens;

    public AuthController(IUserRepository users, ITokenService tokens)
    {
        _users = users;
        _tokens = tokens;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest req)
    {
        if (!Roles.Contains(req.Designation))
            return BadRequest(new { message = "Designation must be Teacher or Student." });
        try
        {
            if (await _users.GetByEmailAsync(req.Email) is not null)
                return Conflict(new { message = "Email already registered." });

            var user = new User
            {
                Name = req.Name, Dob = DateOnly.FromDateTime(req.Dob), Designation = req.Designation,
                Email = req.Email, PasswordHash = PasswordHasher.Hash(req.Password)
            };
            user.Id = await _users.CreateAsync(user);
            return StatusCode(201, new { user.Id, user.Name, user.Designation });
        }
        catch (Exception ex) when (ex is SqlException or DbUpdateException) { return StatusCode(500, new { message = "A database error occurred." }); }
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest req)
    {
        try
        {
            var user = await _users.GetByEmailAsync(req.Email);
            if (user is null || !PasswordHasher.Verify(req.Password, user.PasswordHash))
                return Unauthorized(new { message = "Invalid email or password." });
            return Ok(new { token = _tokens.CreateToken(user), name = user.Name, role = user.Designation });
        }
        catch (Exception ex) when (ex is SqlException or DbUpdateException) { return StatusCode(500, new { message = "A database error occurred." }); }
    }

    /// <summary>Profile of the logged-in user (looked up from the JWT's email claim).</summary>
    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me()
    {
        var principal = HttpContext.User;
        var email = principal.FindFirst(ClaimTypes.Email)?.Value ?? principal.FindFirst("email")?.Value;
        if (string.IsNullOrWhiteSpace(email))
            return Unauthorized(new { message = "Invalid token." });
        try
        {
            var user = await _users.GetByEmailAsync(email);
            if (user is null) return NotFound(new { message = "User not found." });
            return Ok(new { id = user.Id, name = user.Name, email = user.Email, role = user.Designation, dob = user.Dob.ToString("yyyy-MM-dd") });
        }
        catch (Exception ex) when (ex is SqlException or DbUpdateException) { return StatusCode(500, new { message = "A database error occurred." }); }
    }
}
