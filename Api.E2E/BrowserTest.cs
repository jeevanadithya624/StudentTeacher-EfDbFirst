
using System;
using System.IO;
using System.Linq;
using System.Text;
using OpenQA.Selenium;
using OpenQA.Selenium.Chrome;
using OpenQA.Selenium.Support.UI;

namespace Api.E2E;

/// <summary>
/// Base class for Selenium browser tests.
/// The application must be running on localhost:5080.
/// </summary>
public abstract class BrowserTest : IDisposable
{
    protected const string TeacherEmail = "teacher@test.com";
    protected const string TeacherPassword = "Teacher@123";

    protected const string StudentEmail = "student@test.com";
    protected const string StudentPassword = "Student@123";

    protected readonly IWebDriver Driver;
    protected readonly WebDriverWait Wait;

    protected readonly string BaseUrl =
        Environment.GetEnvironmentVariable("E2E_BASE_URL")
        ?? "http://localhost:5080";

    protected BrowserTest()
    {
        var options = new ChromeOptions();

        if (Environment.GetEnvironmentVariable("E2E_HEADLESS") == "1")
        {
            options.AddArgument("--headless=new");
        }

        options.AddArgument("--window-size=1280,900");
        options.AddArgument("--force-device-scale-factor=1");

        // Chrome can show a native "Change your password" popup after login
        // (the seed passwords are weak). While it is open, SendKeys may not
        // reach the page even though JavaScript still works.
        options.AddUserProfilePreference("credentials_enable_service", false);
        options.AddUserProfilePreference("profile.password_manager_enabled", false);
        options.AddUserProfilePreference("profile.password_manager_leak_detection", false);

        options.SetLoggingPreference(
            LogType.Browser,
            LogLevel.All
        );

        Driver = new ChromeDriver(options);

        Wait = new WebDriverWait(
            Driver,
            TimeSpan.FromSeconds(15)
        );

        Driver.Navigate().GoToUrl(BaseUrl);

        // Clear previous login session.
        ((IJavaScriptExecutor)Driver)
            .ExecuteScript("localStorage.clear();");

        Driver.Navigate().Refresh();
    }

    // Find an element and wait until it is visible.
    protected IWebElement Find(string css)
    {
        return Wait.Until(d =>
        {
            var elements = d.FindElements(
                By.CssSelector(css)
            );

            var element = elements.FirstOrDefault(
                e => e.Displayed
            );

            return element;
        })!;
    }

    // Enter text into an input field.
    protected void Type(string css, string text)
    {
        var element = Find(css);

        element.Clear();
        element.SendKeys(text);
    }

    // JavaScript click to avoid screen-coordinate issues.
    protected void Click(string css)
    {
        var element = Find(css);

        ((IJavaScriptExecutor)Driver).ExecuteScript(
            "arguments[0].scrollIntoView({block:'center'});",
            element
        );

        ((IJavaScriptExecutor)Driver).ExecuteScript(
            "arguments[0].click();",
            element
        );
    }

    // Check whether an element exists.
    protected bool Exists(string css)
    {
        return Driver.FindElements(
            By.CssSelector(css)
        ).Count > 0;
    }

    // Login helper.
    protected void Login(string email, string password)
    {
        Click("#tabLogin");

        Type("#loginEmail", email);
        Type("#loginPassword", password);

        Click("#loginSubmit");

        // Wait until logged-in header appears.
        Find("#logout");

        // Wait until records finish loading.
        Wait.Until(d =>
            d.FindElements(
                By.CssSelector(".record-row")
            ).Count > 0
        );
    }

    // Retrieve JWT token.
    protected string? Token()
    {
        return (string?)(
            (IJavaScriptExecutor)Driver
        ).ExecuteScript(
            "return localStorage.getItem('token');"
        );
    }

    // Registration helper.
    protected void Register(
        string name,
        string role,
        string email,
        string password)
    {
        Click("#tabRegister");

        Type("#regName", name);

        Driver.FindElement(
            By.Id("regDob")
        ).SendKeys("10032004");

        new SelectElement(
            Find("#regRole")
        ).SelectByValue(role);

        Type("#regEmail", email);
        Type("#regPassword", password);

        Click("#registerSubmit");
    }

    // Capture diagnostic information.
    private void SaveDiagnostics()
    {
        var directory = Path.Combine(
            Path.GetTempPath(),
            "e2e-shots"
        );

        Directory.CreateDirectory(directory);

        var timestamp = DateTime.Now.ToString(
            "yyyyMMdd-HHmmss-fff"
        );

        var reportPath = Path.Combine(
            directory,
            timestamp + ".txt"
        );

        var screenshotPath = Path.Combine(
            directory,
            timestamp + ".png"
        );

        var report = new StringBuilder();

        try
        {
            report.AppendLine("SELENIUM TEST DIAGNOSTICS");
            report.AppendLine("========================");

            report.AppendLine(
                "URL: " + Driver.Url
            );

            report.AppendLine(
                "Page Title: " + Driver.Title
            );

            report.AppendLine(
                "JWT Token Present: " + (Token() != null)
            );

            report.AppendLine();
            report.AppendLine("PAGE CONTENT");
            report.AppendLine("============");

            report.AppendLine(
                Driver.FindElement(
                    By.TagName("body")
                ).Text
            );

            report.AppendLine();
            report.AppendLine("APPLICATION ERRORS");
            report.AppendLine("==================");

            foreach (var element in Driver.FindElements(
                By.CssSelector(
                    "[role='alert'], .error, .error-message"
                )))
            {
                if (!string.IsNullOrWhiteSpace(element.Text))
                {
                    report.AppendLine(element.Text);
                }
            }

            report.AppendLine();
            report.AppendLine("INPUT FIELD VALUES");
            report.AppendLine("==================");

            foreach (var input in Driver.FindElements(
                By.CssSelector("input, textarea")
            ))
            {
                var id = input.GetAttribute("id");
                var value = input.GetAttribute("value");

                report.AppendLine(
                    $"{id}: {value}"
                );
            }

            report.AppendLine();
            report.AppendLine("BROWSER CONSOLE");
            report.AppendLine("===============");

            try
            {
                foreach (var entry in Driver.Manage()
                    .Logs.GetLog(LogType.Browser))
                {
                    report.AppendLine(
                        $"[{entry.Level}] {entry.Message}"
                    );
                }
            }
            catch (Exception ex)
            {
                report.AppendLine(
                    "Console log unavailable: " + ex.Message
                );
            }

            File.WriteAllText(
                reportPath,
                report.ToString()
            );
        }
        catch (Exception ex)
        {
            File.WriteAllText(
                reportPath,
                "Diagnostic capture failed:\n" + ex
            );
        }

        // Save screenshot independently.
        try
        {
            var screenshot = ((ITakesScreenshot)Driver)
                .GetScreenshot();

            screenshot.SaveAsFile(screenshotPath);
        }
        catch (Exception ex)
        {
            File.WriteAllText(
                Path.Combine(
                    directory,
                    timestamp + "-screenshot-error.txt"
                ),
                ex.ToString()
            );
        }
    }

    // Cleanup after every test.
    public void Dispose()
    {
        try
        {
            SaveDiagnostics();
        }
        catch (Exception ex)
        {
            Console.WriteLine(
                "Diagnostic error: " + ex.Message
            );
        }
        finally
        {
            try
            {
                Driver.Quit();
            }
            catch
            {
                // Browser may already be closed.
            }

            try
            {
                Driver.Dispose();
            }
            catch
            {
                // Ignore cleanup errors.
            }
        }
    }
}
