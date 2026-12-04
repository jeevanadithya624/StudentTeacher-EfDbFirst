# Concept Notes

## MVC / Web API
- **Model** = data classes (`Record`, `User`). **Controller** = C# class handling HTTP + business logic. **View** = JSON consumed by React.
- Web API = RESTful: GET / POST / PUT / DELETE with status codes 200, 201, 204, 400, 401, 403, 404, 409, 500.

## EF Core DB First
- Tables are created first in SQL Server; the database is the source of truth.
- **Scaffold-DbContext** reverse-engineers the tables into entity classes and a DbContext.
- **DbContext** (`AppDbContext`) manages entities and database access; each `DbSet<T>` is a table.
- **Schema changes** are made in SQL Server, then re-scaffolded or adjusted by hand. No migrations.
- Scaffolded classes are `partial`; extra validation uses **Data Annotations** in a separate metadata class.
- Connection string lives in `appsettings.json`. EF parameterizes queries, which prevents SQL injection.
- **DB First vs Code First:** DB First generates C# from an existing database; Code First generates the database from C# classes through migrations.
- Difference from ADO.NET: no hand-written data access SQL or mapping; LINQ is translated to SQL and change tracking builds the INSERT/UPDATE/DELETE.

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

## React concepts used in the UI
- **Components + props**: `RecordList isTeacher` decides which controls are rendered (role-based UI).
- **State and effects**: `useState` for form/search/sort/page state, `useEffect` to load data on mount and to apply the theme.
- **Derived data**: `useMemo` filters and sorts records; pagination is computed from the result (no extra state to keep in sync).
- **Controlled inputs**: input value comes from state, `onChange` updates it.
- **Axios interceptors**: one adds `Authorization: Bearer <jwt>`; the other turns a 401 into an `auth-expired` event so the app logs out.
- **Accessibility**: labelled inputs, `role="alert"` for errors and `role="status"` for success messages, `role="dialog"` for the confirmation modal.
- **Pure helper functions** (`utils/records.js`) are easy to unit test; CSV export escapes quotes and neutralises spreadsheet formulas.

## `GET /api/auth/me`
Reads the **email claim** from the validated JWT and loads that user. 401 if the token has no email, 404 if the user no longer exists.
