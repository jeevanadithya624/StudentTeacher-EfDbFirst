using System.Reflection;
using System.Runtime.CompilerServices;
using Api.Controllers;
using Api.Data;
using Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Moq;
using Xunit;
using Record = Api.Models.Record;

namespace Api.Tests;

public class RecordsControllerTests
{
    private readonly Mock<IRecordRepository> _repo = new();
    private readonly Mock<ILogger<RecordsController>> _logger = new();
    private RecordsController CreateSut() => new(_repo.Object, _logger.Object);

    /// <summary>SqlException has no public constructor; create an uninitialized instance.</summary>
    private static SqlException MakeSqlException() =>
        (SqlException)RuntimeHelpers.GetUninitializedObject(typeof(SqlException));

    // ---------- READ ----------
    [Fact]
    public async Task GetAll_ReturnsOk_WithRecords()
    {
        // Arrange
        var data = new List<Record> { new() { Id = 1, Title = "A" }, new() { Id = 2, Title = "B" } };
        _repo.Setup(r => r.GetAllAsync()).ReturnsAsync(data);
        // Act
        var result = await CreateSut().GetAll();
        // Assert
        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Equal(2, ((IEnumerable<RecordResponse>)ok.Value!).Count());
    }

    [Fact]
    public async Task GetById_ExistingId_ReturnsOk()
    {
        _repo.Setup(r => r.GetByIdAsync(1)).ReturnsAsync(new Record { Id = 1, Title = "A" });
        var result = await CreateSut().GetById(1);
        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Equal("A", ((RecordResponse)ok.Value!).Title);
    }

    [Fact]
    public async Task GetById_MissingId_ReturnsNotFound()
    {
        _repo.Setup(r => r.GetByIdAsync(99)).ReturnsAsync(default(Record));
        Assert.IsType<NotFoundResult>(await CreateSut().GetById(99));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    public async Task GetById_InvalidId_ReturnsBadRequest_AndSkipsRepository(int id)
    {
        var result = await CreateSut().GetById(id);
        Assert.IsType<BadRequestObjectResult>(result);
        _repo.Verify(r => r.GetByIdAsync(It.IsAny<int>()), Times.Never);
    }

    // ---------- CREATE ----------
    [Fact]
    public async Task Create_ValidRecord_ReturnsCreatedAtAction_WithNewId()
    {
        _repo.Setup(r => r.CreateAsync(It.IsAny<Record>())).ReturnsAsync(7);
        var result = await CreateSut().Create(new RecordRequest { Title = "New" });
        var created = Assert.IsType<CreatedAtActionResult>(result);
        Assert.Equal(7, ((RecordResponse)created.Value!).Id);
    }

    [Fact]
    public async Task Create_NullRecord_ReturnsBadRequest()
    {
        Assert.IsType<BadRequestObjectResult>(await CreateSut().Create(null));
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public async Task Create_BlankTitle_ReturnsBadRequest(string title)
    {
        var result = await CreateSut().Create(new RecordRequest { Title = title });
        Assert.IsType<BadRequestObjectResult>(result);
        _repo.Verify(r => r.CreateAsync(It.IsAny<Record>()), Times.Never);
    }

    [Fact]
    public async Task Create_SqlException_Returns500()
    {
        _repo.Setup(r => r.CreateAsync(It.IsAny<Record>())).ThrowsAsync(MakeSqlException());
        var result = await CreateSut().Create(new RecordRequest { Title = "X" });
        Assert.Equal(500, Assert.IsType<ObjectResult>(result).StatusCode);
    }

    // ---------- UPDATE ----------
    [Fact]
    public async Task Update_Existing_ReturnsNoContent_AndUsesRouteId()
    {
        _repo.Setup(r => r.UpdateAsync(It.IsAny<Record>())).ReturnsAsync(true);
        var result = await CreateSut().Update(3, new RecordRequest { Title = "Edited" });
        Assert.IsType<NoContentResult>(result);
        _repo.Verify(r => r.UpdateAsync(It.Is<Record>(x => x.Id == 3)), Times.Once);
    }

    [Fact]
    public async Task Update_Missing_ReturnsNotFound()
    {
        _repo.Setup(r => r.UpdateAsync(It.IsAny<Record>())).ReturnsAsync(false);
        Assert.IsType<NotFoundResult>(await CreateSut().Update(3, new RecordRequest { Title = "T" }));
    }

    [Fact]
    public async Task Update_NullRecord_ReturnsBadRequest()
    {
        Assert.IsType<BadRequestObjectResult>(await CreateSut().Update(3, null));
    }

    [Fact]
    public async Task Create_MapsRequestToEntity_AndReturnsResponseDto()
    {
        _repo.Setup(r => r.CreateAsync(It.IsAny<Record>())).ReturnsAsync(9);
        var result = await CreateSut().Create(new RecordRequest { Title = "T", Description = "D" });
        var dto = Assert.IsType<RecordResponse>(Assert.IsType<CreatedAtActionResult>(result).Value);
        Assert.Equal((9, "T", "D"), (dto.Id, dto.Title, dto.Description));
        _repo.Verify(r => r.CreateAsync(It.Is<Record>(x => x.Title == "T" && x.Description == "D")), Times.Once);
    }

    // ---------- DELETE ----------
    [Fact]
    public async Task Delete_Existing_ReturnsNoContent()
    {
        _repo.Setup(r => r.DeleteAsync(1)).ReturnsAsync(true);
        Assert.IsType<NoContentResult>(await CreateSut().Delete(1));
    }

    [Fact]
    public async Task Delete_Missing_ReturnsNotFound()
    {
        _repo.Setup(r => r.DeleteAsync(1)).ReturnsAsync(false);
        Assert.IsType<NotFoundResult>(await CreateSut().Delete(1));
    }

    [Fact]
    public async Task Delete_SqlException_Returns500()
    {
        _repo.Setup(r => r.DeleteAsync(It.IsAny<int>())).ThrowsAsync(MakeSqlException());
        Assert.Equal(500, Assert.IsType<ObjectResult>(await CreateSut().Delete(1)).StatusCode);
    }

    [Fact]
    public async Task GetAll_SqlException_Returns500()
    {
        _repo.Setup(r => r.GetAllAsync()).ThrowsAsync(MakeSqlException());
        Assert.Equal(500, Assert.IsType<ObjectResult>(await CreateSut().GetAll()).StatusCode);
    }

    // ---------- EF Core exceptions ----------
    [Fact]
    public async Task Create_DbUpdateException_Returns500()
    {
        _repo.Setup(r => r.CreateAsync(It.IsAny<Record>())).ThrowsAsync(new DbUpdateException("save failed"));
        var result = await CreateSut().Create(new RecordRequest { Title = "X" });
        Assert.Equal(500, Assert.IsType<ObjectResult>(result).StatusCode);
    }

    [Fact]
    public async Task Update_DbUpdateException_Returns500()
    {
        _repo.Setup(r => r.UpdateAsync(It.IsAny<Record>())).ThrowsAsync(new DbUpdateException("save failed"));
        var result = await CreateSut().Update(1, new RecordRequest { Title = "X" });
        Assert.Equal(500, Assert.IsType<ObjectResult>(result).StatusCode);
    }

    // ---------- ROLE-BASED ACCESS (Student = read, Teacher = CRUD) ----------
    [Theory]
    [InlineData(nameof(RecordsController.Create))]
    [InlineData(nameof(RecordsController.Update))]
    [InlineData(nameof(RecordsController.Delete))]
    public void WriteActions_RequireTeacherRole(string method)
    {
        var attr = typeof(RecordsController).GetMethod(method)!.GetCustomAttribute<AuthorizeAttribute>();
        Assert.NotNull(attr);
        Assert.Equal("Teacher", attr!.Roles);
    }

    [Theory]
    [InlineData(nameof(RecordsController.GetAll))]
    [InlineData(nameof(RecordsController.GetById))]
    public void ReadActions_DoNotRestrictToTeacher(string method)
    {
        var methodAttr = typeof(RecordsController).GetMethod(method)!.GetCustomAttribute<AuthorizeAttribute>();
        Assert.Null(methodAttr); // inherits class-level [Authorize] only -> any authenticated user
        Assert.NotNull(typeof(RecordsController).GetCustomAttribute<AuthorizeAttribute>());
    }
}

