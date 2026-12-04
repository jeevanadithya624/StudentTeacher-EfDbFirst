# Concept Notes

## MVC / Web API
- **Model** = data classes (`Record`, `User`). **Controller** = C# class handling HTTP + business logic. **View** = JSON consumed by React.
- Web API = RESTful: GET / POST / PUT / DELETE with status codes 200, 201, 204, 400, 401, 403, 404, 409, 500.

## EF Core Code First
- Write C# model classes first; EF generates the schema. **DbContext** (`AppDbContext`) manages entities and DB access; each `DbSet<T>` is a table.
- **Migrations** = version-controlled schema changes: `Add-Migration`, `Update-Database`, `Remove-Migration`.
- **Data Annotations** (`[Required]`, `[StringLength]`) vs **Fluent API** in `OnModelCreating` (unique index on Email, check constraint on Designation, relationships).
- **Seed data** via `HasData` (included in the migration).
- Connection string lives in `appsettings.json`. EF parameterizes queries, which prevents SQL injection.
- Difference from ADO.NET: no hand-written SQL/mapping; LINQ is translated to SQL and change tracking builds the INSERT/UPDATE/DELETE.

## Database design
- **ER diagram**, **normalization** (1NF/2NF/3NF), **joins** (INNER/LEFT/RIGHT/FULL), **subqueries**, **SSMS** for queries and design.

## Testing
- **Unit test** = one unit in isolation, **AAA** (Arrange, Act, Assert). **Moq** mocks `IRecordRepository` so no DB is hit. EF InMemory provider tests the repository itself.
- **Jest + React Testing Library**: render components, mock axios (`jest.mock`), assert on what the user sees; role-based UI = Teacher sees controls, Student does not.
- **Selenium WebDriver**: real browser E2E (register, login/JWT, Teacher CRUD, Student read-only, logout). Run after unit tests pass.
- **Regression testing** = re-run all suites after each change.

## Security
- **JWT** (header.payload.signature) with role claim; React stores it in localStorage and an axios interceptor sends `Authorization: Bearer`.
- Passwords hashed with PBKDF2 + salt. **Role-based authorization** enforced server-side; UI hiding alone is not security (Selenium test calls the API directly as a Student and expects 403).

## OOP in MVC
- Encapsulation (repository hides EF), abstraction (`IRecordRepository`), polymorphism (Moq/real repo behind one interface), dependency injection, single responsibility.
