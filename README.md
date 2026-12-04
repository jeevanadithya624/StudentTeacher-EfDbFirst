# EF Core Code First Full-Stack App (ASP.NET Core Web API + React)

Same API contract as the ADO.NET version (`/api/auth/*`, `/api/records`), same JWT + role rules.
What changed: data access is now **EF Core Code First**, the UI is **React**, tests are **xUnit+Moq / Jest+RTL / Selenium**.

## Layout
- `Api/` – Web API. `Data/AppDbContext.cs` (Fluent API + seed data), `Data/Repositories.cs` (EF-backed repositories), controllers, JWT.
- `client/` – React (Vite) + axios + Jest tests. `npm run build` outputs into `Api/wwwroot`, so IIS Express serves the UI at `/`.
- `Api.Tests/` – xUnit + Moq unit tests (controllers) and EF InMemory repository tests.
- `Api.E2E/` – Selenium WebDriver (C#, xUnit) browser tests.

## First-time setup
1. Edit `Api/appsettings.json` (connection string, JWT key).
2. Create the first migration (Package Manager Console, default project = Api):

       Add-Migration InitialCreate
       Update-Database

   (CLI: `dotnet ef migrations add InitialCreate --project Api` then `dotnet ef database update --project Api`.)
   The app also calls `Database.Migrate()` on startup.
3. Build the UI:

       cd client
       npm install
       npm run build

4. Run `Api` with the **IIS Express** profile (http://localhost:5080).

Seed logins: `teacher@test.com / Teacher@123` (Teacher), `student@test.com / Student@123` (Student).

Other migration commands: `Remove-Migration`, `Add-Migration <Name>` after changing a model.

## Dev mode (hot reload)
Run the API on :5080, then `cd client && npm run dev` (Vite on :5173 proxies `/api`).

## Tests
Run in this order (unit tests first, Selenium last):

    cd Api.Tests && dotnet test          # backend xUnit + Moq
    cd client && npm test                # frontend Jest + React Testing Library
    # start the app on :5080 with the React build, then:
    cd Api.E2E && dotnet test            # Selenium (needs Chrome; set E2E_HEADLESS=1 for headless)

## Roles
Student = read only. Teacher = Create / Read / Update / Delete.
Enforced on the server with `[Authorize(Roles = "Teacher")]` and mirrored in React (`isTeacher` hides the controls).
