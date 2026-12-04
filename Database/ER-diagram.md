# Database design

```mermaid
erDiagram
    USERS {
        int Id PK
        nvarchar100 Name
        date Dob
        nvarchar20 Designation "Teacher or Student"
        nvarchar200 Email UK
        nvarcharmax PasswordHash
    }
    RECORDS {
        int Id PK
        nvarchar200 Title
        nvarchar1000 Description "nullable"
        datetime2 CreatedAt "defaults to now (UTC)"
    }
```

There is no relationship line: records are not owned by a particular user.

## Normalization
- **1NF:** every column holds one value; there are no repeating groups.
- **2NF:** each table has a single-column primary key, so no column depends on part of a key.
- **3NF:** non-key columns depend only on the key, not on another non-key column.
