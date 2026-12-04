# StudentTeacher: ASP.NET Core Web API (EF Core DB First) + React

Teachers create, edit and delete records; students can only read them. JWT authentication, role-based authorization on the server and in the UI.

## What's in the UI
- **Navbar** with Records / Profile tabs, user avatar, role badge, light/dark **theme toggle** (remembered), logout.
- **Records dashboard**: summary cards, **search**, **sort** (newest, oldest, A-Z, Z-A), **pagination** (8 per page), **Export CSV**, loading skeletons and empty states.
- **Teacher tools**: add form, inline edit, **delete confirmation dialog**, toast notifications.
- **Profile page** (`GET /api/auth/me`): name, email, date of birth, role and what the role may do.
- **Login / Register**: show/hide password, password-strength meter, "account created" notice.
- **Session handling**: an expired or invalid JWT (HTTP 401) returns the user to the login screen with a message.

## Layout
- `Api/` Web API: `Data/AppDbContext.cs` and `Models/` (scaffolded from the database), `Data/Repositories.cs`, controllers, JWT.
- `Database/` SQL script for the tables and seed data, practice queries, ER diagram.
- `client/` React (Vite) + axios. `npm run build` writes into `Api/wwwroot`, so IIS Express serves the UI at `/`.
- `Api.Tests/` xUnit + Moq (controllers) and EF InMemory repository tests.
- `Api.E2E/` Selenium WebDriver (C#, xUnit) browser tests.

## Run it
1. In SSMS, connect to your SQL Server and run `Database/01_create_database.sql` (creates `SchoolDbFirst`).
2. Configuration (nothing secret is committed):
   - Copy `Api/appsettings.example.json` to `Api/appsettings.json` (git-ignored) and set your SQL Server name.
   - Set the JWT signing key with .NET User Secrets (run in the `Api` folder):

         dotnet user-secrets set "Jwt:Key" "<random value, 32+ characters>"

     For deployment use the environment variable `Jwt__Key`. The API refuses to start without a valid key.
3. Scaffold the model from the database (Package Manager Console, default project `Api`):

       Scaffold-DbContext "Name=ConnectionStrings:DefaultConnection" Microsoft.EntityFrameworkCore.SqlServer -Project Api -StartupProject Api -OutputDir Models -ContextDir Data -Context AppDbContext -Tables Users,Records -NoOnConfiguring -Force

   CLI alternative (needs `dotnet tool install --global dotnet-ef --version 8.*`):

       dotnet ef dbcontext scaffold "Name=ConnectionStrings:DefaultConnection" Microsoft.EntityFrameworkCore.SqlServer --project Api --output-dir Models --context-dir Data --context AppDbContext --table Users --table Records --no-onconfiguring --force

4. Build the UI: `cd client`, `npm install`, `npm run build`.
5. Run `Api` with the **IIS Express** profile (http://localhost:5080).

## Changing the schema
Change the table in SQL Server first (and update the script), then run the scaffold command again.
`-Force` overwrites `AppDbContext.cs`, `Record.cs` and `User.cs`. Put your own code in other files, as
`Models/RecordMetadata.cs` (validation) and `Models/Requests.cs` do.

Seed logins: `teacher@test.com / Teacher@123` (Teacher), `student@test.com / Student@123` (Student).

Dev mode with hot reload: run the API on :5080, then `cd client && npm run dev` (Vite on :5173 proxies `/api`).

## Tests (unit first, Selenium last)

    cd Api.Tests && dotnet test          # backend xUnit + Moq + EF InMemory
    cd client && npm test                # Jest + React Testing Library (55 tests)
    # start the app on :5080 with the React build, then:
    cd Api.E2E && dotnet test            # Selenium (needs Chrome; E2E_HEADLESS=1 for headless)

## API
| Method | Route | Access |
|---|---|---|
| POST | `/api/auth/register` | anonymous |
| POST | `/api/auth/login` | anonymous |
| GET | `/api/auth/me` | any logged-in user |
| GET | `/api/records`, `/api/records/{id}` | Student, Teacher |
| POST / PUT / DELETE | `/api/records[/{id}]` | Teacher only |

## Security notes
- Passwords are stored only as PBKDF2 (SHA-256, per-user salt) hashes; hashes are never returned by the API.
- The assignment requires that both Students and Teachers can self-register, so `POST /api/auth/register` accepts either designation. In a real deployment, restrict Teacher creation to an administrator.
- Seed logins in `Database/01_create_database.sql` are demo accounts only. Change or remove them outside local development.

## IIS Express
Open the solution in Visual Studio, choose the **IIS Express** profile for `Api` and press F5 (http://localhost:5080). Build the React app first (`npm run build` in `client`) so the UI is served from `Api/wwwroot`.
