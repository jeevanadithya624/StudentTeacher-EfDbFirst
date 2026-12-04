# StudentTeacher: ASP.NET Core Web API (EF Core Code First) + React

Teachers create, edit and delete records; students can only read them. JWT authentication, role-based authorization on the server and in the UI.

## What's in the UI
- **Navbar** with Records / Profile tabs, user avatar, role badge, light/dark **theme toggle** (remembered), logout.
- **Records dashboard**: summary cards, **search**, **sort** (newest, oldest, A-Z, Z-A), **pagination** (8 per page), **Export CSV**, loading skeletons and empty states.
- **Teacher tools**: add form, inline edit, **delete confirmation dialog**, toast notifications.
- **Profile page** (`GET /api/auth/me`): name, email, date of birth, role and what the role may do.
- **Login / Register**: show/hide password, password-strength meter, "account created" notice.
- **Session handling**: an expired or invalid JWT (HTTP 401) returns the user to the login screen with a message.

## Layout
- `Api/` Web API: `Data/AppDbContext.cs` (Fluent API + seed data), `Data/Repositories.cs`, controllers, JWT, `Migrations/`.
- `client/` React (Vite) + axios. `npm run build` writes into `Api/wwwroot`, so IIS Express serves the UI at `/`.
- `Api.Tests/` xUnit + Moq (controllers) and EF InMemory repository tests.
- `Api.E2E/` Selenium WebDriver (C#, xUnit) browser tests.

## Run it
1. `Api/appsettings.json`: set the connection string and JWT key.
2. Package Manager Console (default project `Api`): `Update-Database` (the `InitialCreate` migration is included; there are no schema changes in this version).
3. Build the UI: `cd client`, `npm install`, `npm run build`.
4. Run `Api` with the **IIS Express** profile (http://localhost:5080).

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
