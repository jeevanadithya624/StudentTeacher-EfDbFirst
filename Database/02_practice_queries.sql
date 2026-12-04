/*  SSMS practice: joins and subqueries. Read-only. */
USE SchoolDbFirst;
GO

-- The two tables have no foreign key between them, so the joins below
-- use a small inline table of role permissions.

-- INNER JOIN: each user with what their role may do
SELECT u.Name, u.Designation, p.Permission
FROM dbo.Users AS u
INNER JOIN (VALUES (N'Teacher', N'Create, Read, Update, Delete'),
                   (N'Student', N'Read only')) AS p (Role, Permission)
        ON p.Role = u.Designation;

-- LEFT JOIN: every role, including roles that have no users
SELECT r.Role, COUNT(u.Id) AS UserCount
FROM (VALUES (N'Teacher'), (N'Student'), (N'Admin')) AS r (Role)
LEFT JOIN dbo.Users AS u ON u.Designation = r.Role
GROUP BY r.Role;

-- Subquery: records created on or after the average creation date
SELECT Id, Title, CreatedAt
FROM dbo.Records
WHERE CAST(CAST(CreatedAt AS DATETIME) AS FLOAT) >=
      (SELECT AVG(CAST(CAST(CreatedAt AS DATETIME) AS FLOAT)) FROM dbo.Records);

-- Subquery: the youngest user
SELECT Name, Dob
FROM dbo.Users
WHERE Dob = (SELECT MAX(Dob) FROM dbo.Users);
