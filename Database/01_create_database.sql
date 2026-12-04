/*  DB First: SQL Server is the source of truth.
    Run this in SSMS BEFORE scaffolding or starting the API.
    Safe to run more than once. */

IF DB_ID(N'SchoolDbFirst') IS NULL
    CREATE DATABASE SchoolDbFirst;
GO

USE SchoolDbFirst;
GO

IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
CREATE TABLE dbo.Users
(
    Id           INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Users PRIMARY KEY,
    Name         NVARCHAR(100) NOT NULL,
    Dob          DATE          NOT NULL,
    Designation  NVARCHAR(20)  NOT NULL
        CONSTRAINT CK_Users_Designation CHECK (Designation IN (N'Teacher', N'Student')),
    Email        NVARCHAR(200) NOT NULL,
    PasswordHash NVARCHAR(MAX) NOT NULL
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'IX_Users_Email' AND object_id = OBJECT_ID(N'dbo.Users'))
    CREATE UNIQUE INDEX IX_Users_Email ON dbo.Users (Email);
GO

IF OBJECT_ID(N'dbo.Records', N'U') IS NULL
CREATE TABLE dbo.Records
(
    Id          INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Records PRIMARY KEY,
    Title       NVARCHAR(200)  NOT NULL,
    Description NVARCHAR(1000) NULL,
    CreatedAt   DATETIME2      NOT NULL CONSTRAINT DF_Records_CreatedAt DEFAULT (SYSUTCDATETIME())
);
GO

/* Seed logins: teacher@test.com / Teacher@123, student@test.com / Student@123
   Only PBKDF2 hashes are stored. */
IF NOT EXISTS (SELECT 1 FROM dbo.Users)
    INSERT INTO dbo.Users (Name, Dob, Designation, Email, PasswordHash)
    VALUES
    (N'Demo Teacher', '19850615', N'Teacher', N'teacher@test.com',
     N'AQIDBAUGBwgJCgsMDQ4PEA==.6iJ2PFDqK3a3g8He45KX29mjdejp8JWsWXkpkKBMKPs='),
    (N'Demo Student', '20040310', N'Student', N'student@test.com',
     N'ERITFBUWFxgZGhscHR4fIA==.AZq0CpNa3hXb2trC+9/yC/9S+lzgDecbtXc4Fmht4ik=');
GO

IF NOT EXISTS (SELECT 1 FROM dbo.Records)
    INSERT INTO dbo.Records (Title, Description, CreatedAt)
    VALUES
    (N'Algebra',         N'Equations and functions', '2026-01-01T00:00:00'),
    (N'Physics',         N'Mechanics and motion',    '2026-01-01T00:00:00'),
    (N'Data Structures', N'Arrays, lists and trees', '2026-01-01T00:00:00');
GO
