using Api.Controllers;
using Api.Data;
using Api.Models;
using Api.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Moq;
using System.Security.Claims;
using Xunit;

namespace Api.Tests;

public class AuthControllerTests
{
    private readonly Mock<IUserRepository> _users = new();
    private readonly Mock<ITokenService> _tokens = new();
    private AuthController CreateSut() => new(_users.Object, _tokens.Object);

    private static RegisterRequest Req(string role = "Student") => new()
    {
        Name = "Test", Dob = new DateTime(2004, 1, 1), Designation = role,
        Email = "t@test.com", Password = "secret123"
    };

    [Fact]
    public async Task Register_Valid_Returns201_AndStoresHashedPassword()
    {
        _users.Setup(u => u.GetByEmailAsync("t@test.com")).ReturnsAsync(default(User));
        _users.Setup(u => u.CreateAsync(It.IsAny<User>())).ReturnsAsync(5);

        var result = await CreateSut().Register(Req());

        Assert.Equal(201, Assert.IsType<ObjectResult>(result).StatusCode);
        _users.Verify(u => u.CreateAsync(It.Is<User>(x => x.PasswordHash != "secret123" && x.PasswordHash.Contains('.') && x.Dob == new DateOnly(2004, 1, 1))), Times.Once);
    }

    [Fact]
    public async Task Register_InvalidDesignation_ReturnsBadRequest()
    {
        Assert.IsType<BadRequestObjectResult>(await CreateSut().Register(Req("Admin")));
    }

    [Fact]
    public async Task Register_DuplicateEmail_ReturnsConflict()
    {
        _users.Setup(u => u.GetByEmailAsync("t@test.com")).ReturnsAsync(new User { Email = "t@test.com" });
        Assert.IsType<ConflictObjectResult>(await CreateSut().Register(Req()));
    }

    [Fact]
    public async Task Register_DbUpdateException_Returns500()
    {
        _users.Setup(u => u.GetByEmailAsync(It.IsAny<string>())).ReturnsAsync(default(User));
        _users.Setup(u => u.CreateAsync(It.IsAny<User>())).ThrowsAsync(new DbUpdateException("fail"));
        Assert.Equal(500, Assert.IsType<ObjectResult>(await CreateSut().Register(Req())).StatusCode);
    }

    [Fact]
    public async Task Login_ValidCredentials_ReturnsTokenAndRole()
    {
        var user = new User { Name = "T", Email = "t@test.com", Designation = "Teacher", PasswordHash = PasswordHasher.Hash("secret123") };
        _users.Setup(u => u.GetByEmailAsync("t@test.com")).ReturnsAsync(user);
        _tokens.Setup(t => t.CreateToken(user)).Returns("jwt-token");

        var result = await CreateSut().Login(new LoginRequest { Email = "t@test.com", Password = "secret123" });

        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Contains("jwt-token", ok.Value!.ToString());
    }

    [Fact]
    public async Task Login_WrongPassword_ReturnsUnauthorized()
    {
        var user = new User { Email = "t@test.com", PasswordHash = PasswordHasher.Hash("secret123") };
        _users.Setup(u => u.GetByEmailAsync("t@test.com")).ReturnsAsync(user);
        Assert.IsType<UnauthorizedObjectResult>(await CreateSut().Login(new LoginRequest { Email = "t@test.com", Password = "nope" }));
    }

    [Fact]
    public async Task Login_UnknownUser_ReturnsUnauthorized()
    {
        _users.Setup(u => u.GetByEmailAsync(It.IsAny<string>())).ReturnsAsync(default(User));
        Assert.IsType<UnauthorizedObjectResult>(await CreateSut().Login(new LoginRequest { Email = "x@test.com", Password = "x" }));
    }

    // ---------- GET /api/auth/me ----------
    private AuthController CreateSutFor(params Claim[] claims)
    {
        var sut = CreateSut();
        sut.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(new ClaimsIdentity(claims, "test")) }
        };
        return sut;
    }

    [Fact]
    public async Task Me_ValidToken_ReturnsProfile()
    {
        _users.Setup(u => u.GetByEmailAsync("t@test.com"))
              .ReturnsAsync(new User { Id = 7, Name = "Test", Email = "t@test.com", Designation = "Teacher", Dob = new DateOnly(1990, 5, 20) });

        var result = await CreateSutFor(new Claim(ClaimTypes.Email, "t@test.com")).Me();

        var text = Assert.IsType<OkObjectResult>(result).Value!.ToString()!;
        Assert.Contains("t@test.com", text);
        Assert.Contains("Teacher", text);
        Assert.Contains("1990-05-20", text);
    }

    [Fact]
    public async Task Me_NoEmailClaim_ReturnsUnauthorized()
    {
        Assert.IsType<UnauthorizedObjectResult>(await CreateSutFor().Me());
    }

    [Fact]
    public async Task Me_UserNoLongerExists_ReturnsNotFound()
    {
        _users.Setup(u => u.GetByEmailAsync(It.IsAny<string>())).ReturnsAsync(default(User));
        Assert.IsType<NotFoundObjectResult>(await CreateSutFor(new Claim(ClaimTypes.Email, "gone@test.com")).Me());
    }

    [Fact]
    public async Task Me_DbUpdateException_Returns500()
    {
        _users.Setup(u => u.GetByEmailAsync(It.IsAny<string>())).ThrowsAsync(new DbUpdateException("fail"));
        var result = await CreateSutFor(new Claim(ClaimTypes.Email, "t@test.com")).Me();
        Assert.Equal(500, Assert.IsType<ObjectResult>(result).StatusCode);
    }
}
