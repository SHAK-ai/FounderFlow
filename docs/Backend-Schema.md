# FounderFlow — Backend Schema

**Version:** 1.0 · **Source of truth:** src/lib/schema.ts and the Drizzle SQL migration  
**Date:** 2026-12-11

## 1. Entity relationships

~~~mermaid
erDiagram
  USERS ||--o{ SAVED_STARTUPS : saves
  STARTUPS ||--o{ SAVED_STARTUPS : is_saved
  STARTUPS ||--o{ FOUNDERS : lists
  FOUNDERS ||--o{ FOUNDER_CONTACTS : has
  STARTUPS ||--o{ STARTUP_METRICS : has
  USERS ||--o{ OUTREACH_HISTORY : owns
  STARTUPS o|--o{ OUTREACH_HISTORY : references
  FOUNDERS o|--o{ OUTREACH_HISTORY : references
  USERS {
    uuid id PK
    text full_name
    text email UK
    text password_hash
    text preferred_gmail
    timestamp created_at
    timestamp updated_at
  }
  STARTUPS {
    uuid id PK
    text name
    text description
    text website
    text industry
    text country
    text city
    integer founded_year
    text stage
    text business_model
    text linkedin_url
    text logo_url
    text verification_status
    text source_url
    timestamp created_at
    timestamp updated_at
  }
  FOUNDERS {
    uuid id PK
    uuid startup_id FK
    text name
    text role
    text linkedin_url
    timestamp created_at
    timestamp updated_at
  }
  FOUNDER_CONTACTS {
    uuid id PK
    uuid founder_id FK
    text email
    text source_url
    text verification_status
    timestamp last_verified_at
  }
  STARTUP_METRICS {
    uuid id PK
    uuid startup_id FK
    text metric_type
    text metric_value
    text currency
    text source_url
    timestamp verified_at
  }
  SAVED_STARTUPS {
    uuid id PK
    uuid user_id FK
    uuid startup_id FK
    timestamp created_at
  }
  OUTREACH_HISTORY {
    uuid id PK
    uuid user_id FK
    uuid startup_id FK
    uuid founder_id FK
    text recipient_email
    text recipient_name
    text company
    text subject
    text body
    text purpose
    text tone
    text status
    timestamp created_at
    timestamp updated_at
  }
~~~

## 2. Tables and constraints

### users

- UUID primary key.
- Email is unique; registration lowercases it and restricts it to @gmail.com.
- Password hash stores bcrypt output, never plaintext.
- Preferred Gmail is required and defaults to the registering address.

### startups

- Shared company record; currently has no user_id.
- Name is required. Other company fields and source URL are nullable.
- Verification status defaults to unverified.
- Indexes: startup_name_idx and startup_industry_idx.

### founders and founder_contacts

- Founder belongs to a startup; deleting startup cascades to founders.
- Founder name is required; role/LinkedIn are optional.
- Contact belongs to founder; deleting founder cascades to contacts.
- Contact email is required; unique constraint is (founder_id, email).
- Source and verification fields preserve provenance/state.

### startup_metrics

- Metric belongs to startup; deletion cascades.
- Metric type, value, and source URL are required.
- Currency and verified timestamp are optional.

### saved_startups

- User-to-startup relation; deleting either side cascades.
- Unique constraint: (user_id, startup_id).

### outreach_history

- Draft belongs to user; deleting user cascades.
- Startup and founder references are optional and set null when the linked record is deleted.
- Subject and body are required.
- Status defaults to Draft; API accepts Draft, Opened in Gmail, Sent, Replied, Follow-up required, or Archived.
- Index: outreach_user_idx.

## 3. Ownership and visibility

- saved_startups and outreach_history are user-scoped.
- startups, founders, founder_contacts, and startup_metrics are global/shared in the current implementation.
- Per-user private company directories require a migration and explicit ownership/filter rules.

## 4. Migration workflow

1. Edit schema in src/lib/schema.ts.
2. Generate SQL with npm run db:generate.
3. Review the generated migration.
4. Apply with npm run db:migrate against the intended Neon branch.

Do not change production schema without a matching migration.
