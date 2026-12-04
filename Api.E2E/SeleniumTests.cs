
using System;
using System.Linq;
using OpenQA.Selenium;
using Xunit;

namespace Api.E2E;

public class SeleniumTests : BrowserTest
{
    // Find a record row using its title.
    private IWebElement FindRecordRow(string title)
    {
        return Wait.Until(d =>
            d.FindElements(By.CssSelector("tr.record-row"))
                .FirstOrDefault(row =>
                    row.FindElements(By.CssSelector(".rec-title"))
                        .Any(cell => cell.Text.Trim() == title)
                )
        )!;
    }

    // Wait until a record appears.
    private void WaitForRecord(string title)
    {
        try
        {
            Wait.Until(d =>
                d.FindElements(
                    By.CssSelector("tr.record-row .rec-title")
                ).Any(cell => cell.Text.Trim() == title)
            );
        }
        catch (WebDriverTimeoutException ex)
        {
            throw new WebDriverTimeoutException(
                $"Row '{title}' was not rendered.\n{DescribeLayers()}",
                ex
            );
        }
    }

    // Record every axios (XMLHttpRequest) call and its response.
    private void CaptureHttp()
    {
        ((IJavaScriptExecutor)Driver).ExecuteScript(@"
            window.__e2eHttp = [];
            const open = XMLHttpRequest.prototype.open;
            const send = XMLHttpRequest.prototype.send;

            XMLHttpRequest.prototype.open = function (method, url) {
                this.__e2e = method.toUpperCase() + ' ' + url;
                return open.apply(this, arguments);
            };

            XMLHttpRequest.prototype.send = function () {
                this.addEventListener('loadend', () => window.__e2eHttp.push(
                    this.__e2e + ' -> ' + this.status + ' ' + this.responseText
                ));
                return send.apply(this, arguments);
            };
        ");
    }

    private string HttpLog() =>
        (string)((IJavaScriptExecutor)Driver).ExecuteScript(
            "return (window.__e2eHttp || []).join('\\n');"
        )!;

    // Report HTTP, database and screen state separately.
    private string DescribeLayers()
    {
        // GET /api/records reads SQL Server, not React state.
        var stored = ((IJavaScriptExecutor)Driver).ExecuteAsyncScript(@"
            const done = arguments[arguments.length - 1];

            fetch('/api/records', {
                cache: 'no-store',
                headers: {
                    Authorization: 'Bearer ' + localStorage.getItem('token')
                }
            }).then(async r => done(r.status + ' ' + await r.text()))
              .catch(e => done('request failed: ' + e));
        ");

        var screen = (string)((IJavaScriptExecutor)Driver).ExecuteScript(@"
            const list = (css, read) =>
                JSON.stringify([...document.querySelectorAll(css)].map(read));

            return 'titles ' + list('.rec-title', e => e.textContent) +
                '\ninputs ' + list('input', e => e.className + e.id + '=' + e.value) +
                '\nerrors ' + list('[role=alert]', e => e.textContent);
        ")!;

        return $"HTTP:\n{HttpLog()}\nDATABASE:\n{stored}\nSCREEN:\n{screen}";
    }

    // Reload so the table is rebuilt from the database.
    private void ReloadFromServer()
    {
        Driver.Navigate().Refresh();

        Wait.Until(d =>
            d.FindElements(By.CssSelector(".record-row")).Count > 0
        );

        CaptureHttp();
    }

    // Wait until a record disappears.
    // React may replace table elements during rendering,
    // so fetch fresh elements on every polling attempt.
    private void WaitForRecordRemoval(string title)
    {
        Wait.Until(d =>
        {
            try
            {
                var cells = d.FindElements(
                    By.CssSelector("tr.record-row .rec-title")
                );

                return !cells.Any(cell =>
                    cell.Text.Trim() == title
                );
            }
            catch (StaleElementReferenceException)
            {
                // React re-rendered the table.
                // Retry with fresh elements.
                return false;
            }
        });
    }

    // Populate React-controlled inputs using the native value setter.
    private void SetReactInputValue(string css, string value)
    {
        var input = Find(css);

        ((IJavaScriptExecutor)Driver).ExecuteScript(@"
            const element = arguments[0];
            const newValue = arguments[1];

            const setter = Object.getOwnPropertyDescriptor(
                window.HTMLInputElement.prototype,
                'value'
            ).set;

            setter.call(element, newValue);

            element.dispatchEvent(
                new Event('input', { bubbles: true })
            );

            element.dispatchEvent(
                new Event('change', { bubbles: true })
            );
        ", input, value);

        Wait.Until(d =>
            d.FindElement(By.CssSelector(css))
             .GetDomProperty("value") == value
        );

        Console.WriteLine($"Successfully populated {css}");
    }

    // JavaScript click helper.
    private void JavaScriptClick(IWebElement element)
    {
        ((IJavaScriptExecutor)Driver).ExecuteScript(
            "arguments[0].scrollIntoView({block:'center'}); arguments[0].click();",
            element
        );
    }

    // 1. Registration tests

    [Theory]
    [InlineData("Student")]
    [InlineData("Teacher")]
    public void Register_NewUser_ThenLogin_ShowsRoleInHeader(string role)
    {
        var email = $"{role.ToLower()}_{Guid.NewGuid():N}@test.com";

        Register("E2E User", role, email, "Passw0rd!");

        Wait.Until(d =>
            d.FindElements(By.Id("loginEmail")).Count > 0 ||
            d.FindElements(By.Id("authMessage")).Count > 0
        );

        Login(email, "Passw0rd!");

        Assert.Equal(role, Find("#userRole").Text);
    }

    [Fact]
    public void Register_DuplicateEmail_ShowsError()
    {
        Register(
            "Dup",
            "Student",
            StudentEmail,
            "Passw0rd!"
        );

        Assert.Contains(
            "already registered",
            Find("#authError").Text,
            StringComparison.OrdinalIgnoreCase
        );
    }

    // 2. Login and JWT tests

    [Fact]
    public void Login_ValidTeacher_StoresJwt_AndSurvivesRefresh()
    {
        Login(TeacherEmail, TeacherPassword);

        var token = Token();

        Assert.False(string.IsNullOrEmpty(token));
        Assert.Equal(3, token!.Split('.').Length);

        Driver.Navigate().Refresh();

        Assert.Equal("Teacher", Find("#userRole").Text);

        Find("#recordsTable");
    }

    [Fact]
    public void Login_WrongPassword_ShowsError_AndStoresNoToken()
    {
        Click("#tabLogin");

        Type("#loginEmail", TeacherEmail);
        Type("#loginPassword", "wrong-password");

        Click("#loginSubmit");

        Assert.Contains(
            "Invalid email or password",
            Find("#authError").Text
        );

        Assert.Null(Token());
    }

    // 3. Teacher CRUD test

    [Fact]
    public void Teacher_Can_Create_Update_Delete_Record()
    {
        Login(TeacherEmail, TeacherPassword);
        CaptureHttp();

        var title = $"E2E {Guid.NewGuid():N}"[..12];
        var edited = title + " v2";

        // CREATE RECORD

        SetReactInputValue("#newTitle", title);

        SetReactInputValue(
            "#newDescription",
            "created by selenium"
        );

        // Verify input values before submitting.
        Assert.Equal(
            title,
            Find("#newTitle").GetDomProperty("value")
        );

        Assert.Equal(
            "created by selenium",
            Find("#newDescription").GetDomProperty("value")
        );

        // Submit.
        Click("#addRecord");

        WaitForRecord(title);

        Assert.Contains("POST /api/records -> 201", HttpLog());

        ReloadFromServer();
        WaitForRecord(title);

        var createdRow = FindRecordRow(title);

        Assert.Contains(title, createdRow.Text);

        // UPDATE RECORD

        var editButton = createdRow.FindElement(
            By.CssSelector(".edit-btn")
        );

        JavaScriptClick(editButton);

        SetReactInputValue(".edit-title", edited);

        Click(".save-btn");

        WaitForRecord(edited);

        Assert.Contains("-> 204", HttpLog());

        ReloadFromServer();
        WaitForRecord(edited);

        var updatedRow = FindRecordRow(edited);

        Assert.Contains(edited, updatedRow.Text);

        // DELETE RECORD

        var deleteButton = updatedRow.FindElement(
            By.CssSelector(".delete-btn")
        );

        JavaScriptClick(deleteButton);

        // The app asks for confirmation before deleting.
        Click("#confirmDelete");

        // Wait for the row to disappear without using stale elements.
        WaitForRecordRemoval(edited);

        Assert.Contains("DELETE /api/records/", HttpLog());

        // Verify deletion again after loading records from the server.
        ReloadFromServer();

        WaitForRecordRemoval(edited);
    }

    // 4. Student read-only tests

    [Fact]
    public void Student_SeesRecords_ButNoCreateUpdateDeleteControls()
    {
        Login(StudentEmail, StudentPassword);

        Find("#recordsTable");

        Wait.Until(d =>
            d.FindElements(
                By.CssSelector(".record-row")
            ).Count > 0
        );

        Assert.False(Exists("#addRecord"));
        Assert.False(Exists("#newTitle"));
        Assert.False(Exists(".edit-btn"));
        Assert.False(Exists(".delete-btn"));
    }

    [Fact]
    public void Student_Token_CannotCallWriteEndpoint_Returns403()
    {
        Login(StudentEmail, StudentPassword);

        var status = ((IJavaScriptExecutor)Driver)
            .ExecuteAsyncScript(@"
                const done = arguments[arguments.length - 1];

                fetch('/api/records', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: 'Bearer ' +
                            localStorage.getItem('token')
                    },
                    body: JSON.stringify({
                        title: 'hack'
                    })
                }).then(r => done(r.status));
            ");

        Assert.Equal(403L, status);
    }

    // 5. Logout test

    [Fact]
    public void Logout_ClearsToken_AndReturnsToLogin()
    {
        Login(TeacherEmail, TeacherPassword);

        Click("#logout");

        Find("#loginEmail");

        Assert.Null(Token());
        Assert.False(Exists("#recordsTable"));

        Driver.Navigate().Refresh();

        Find("#loginEmail");
    }

    // 6. New UI features ----------------------------------------------------

    [Fact]
    public void Search_FiltersRecordsByTitle()
    {
        Login(StudentEmail, StudentPassword);

        SetReactInputValue("#searchInput", "algebra");

        Wait.Until(d => d.FindElements(By.CssSelector("tr.record-row")).Count == 1);
        Assert.Equal("Algebra", Find("tr.record-row .rec-title").Text);

        SetReactInputValue("#searchInput", "zzz-no-match");
        Wait.Until(d => d.FindElements(By.CssSelector("tr.record-row")).Count == 0);
        Assert.Contains("No records match", Find("#emptyState").Text);
    }

    [Fact]
    public void Profile_ShowsLoggedInUsersDetails()
    {
        Login(StudentEmail, StudentPassword);

        Click("#navProfile");

        Assert.Equal(StudentEmail, Find("#profileEmail").Text);
        Assert.Equal("Student", Find("#profileRole").Text);
    }

    [Fact]
    public void ThemeToggle_SwitchesTheme_AndSurvivesRefresh()
    {
        Login(TeacherEmail, TeacherPassword);
        var js = (IJavaScriptExecutor)Driver;
        const string readTheme = "return document.documentElement.dataset.theme;";

        var before = (string)js.ExecuteScript(readTheme)!;
        Click("#themeToggle");
        var after = (string)js.ExecuteScript(readTheme)!;
        Assert.NotEqual(before, after);

        Driver.Navigate().Refresh();
        Find("#logout");
        Assert.Equal(after, (string)js.ExecuteScript(readTheme)!);
    }

    [Fact]
    public void Teacher_Delete_CanBeCancelled_FromConfirmDialog()
    {
        Login(TeacherEmail, TeacherPassword);
        var before = Driver.FindElements(By.CssSelector("tr.record-row")).Count;

        Click(".delete-btn");
        Find("#confirmDialog");
        Click("#cancelDelete");

        Wait.Until(d => d.FindElements(By.Id("confirmDialog")).Count == 0);
        Assert.Equal(before, Driver.FindElements(By.CssSelector("tr.record-row")).Count);
    }
}
