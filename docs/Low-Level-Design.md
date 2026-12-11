# FounderFlow — Low-Level Design

**Version:** 1.0 · **Status:** As-built baseline · **Date:** 2026-12-11

## 1. Web application structure

| Path | Responsibility |
|---|---|
| src/app/page.tsx | Public landing page |
| src/app/[...slug]/page.tsx | Login/register and workspace pages, directory, assistant, outreach, import, settings |
| src/app/about/page.tsx | Author profile and public links |
| src/components/CompanyLookup.tsx | Company search, sourced result cards, save and pitch actions |
| src/components/NightVisionToggle.tsx | Persistent local theme toggle |
| src/lib/auth.ts | JWT creation/verification and session cookie |
| src/lib/db.ts | Neon driver and Drizzle connection |
| src/lib/schema.ts | Database table definitions |

## 2. HTTP API contracts

All API payloads use JSON unless noted. Auth-required endpoints read founderflow_session.

| Method/path | Auth | Request | Result |
|---|---:|---|---|
| POST /api/auth/register | No | name, email, password; Gmail address, 10–128 chars | ok; sets session |
| POST /api/auth/login | No | email, password | ok; sets session |
| POST /api/auth/logout | Optional | No body | Clears cookie |
| GET /api/auth/me | Optional | — | User object or null |
| GET /api/startups?q=&saved=1 | saved filter requires auth | Optional query | startup list |
| POST /api/startups | Yes | Startup fields, optional founderName or people[] | Created startup |
| GET /api/startups/:id | Current route does not require auth | — | Startup, founders/contacts, metrics |
| POST /api/startups/:id/metrics | Yes | metricType, metricValue, optional currency, sourceUrl | Created metric |
| POST /api/saved | Yes | startupId | Toggles saved relation |
| GET /api/outreach | Yes | — | Current user's history |
| POST /api/outreach | Yes | Draft fields; optional id updates owned row | Created/updated outreach |
| DELETE /api/outreach?id=... | Yes | Record ID query | ok |
| POST /api/settings | Yes | gmail address | ok |
| GET /api/dashboard | Yes | — | Startup/founder/saved/outreach counts |
| POST /api/ai | Yes | Recipient/company/purpose/tone/context | Subject, body, rationale |
| GET /api/company-search?q=...&country=pk | Yes | Company name/domain, optional Pakistan web-search region | Companies, source label, and optional public research links |

Typical errors: 400 validation, 401 unauthenticated, 404 missing owned record, 409 duplicate email, 429 AI limit, 502/503 upstream/database failure.

## 3. Authentication details

- Registration lowercases email, restricts it to @gmail.com, checks uniqueness, hashes with bcrypt cost 12, creates user, and sets session.
- Login loads user by normalized email and uses bcrypt compare.
- Session JWT uses HS256 with sub=userId, issued-at time, and seven-day expiry.
- Cookie options: HTTP-only, path /, SameSite=Lax, Secure in production, seven-day max age.
- Logout deletes cookie.

## 4. Company lookup algorithm

1. Validate query and require signed-in user.
2. Search Wikidata (up to 15 candidates); optionally request one page from Apify Google Search when `APIFY_API_TOKEN` is set, with an API spend cap of USD 0.01 and business lead enrichment disabled.
3. Retrieve labels/descriptions/claims; retain entities with configured company types or company/business descriptions.
4. Retrieve linked founder, CEO, chair, industry, country, and headquarters entities.
5. For up to three results with HTTPS websites, request homepage and up to five same-origin links with paths suggesting About/team/leadership/founder/management/contact.
6. Use a five-second timeout; reject non-HTTPS and common private/local hosts; do not follow redirects.
7. Extract visible mailto links and executive Person JSON-LD entries; remove obvious example.com/.org/.net placeholders.
8. Keep company emails separate. Associate an email to a manager only when it appears in that person's structured record.
9. Link to Wikidata or official page and show up to eight additional public search results for manual source review. Some sites block requests or expose no structured facts, so data may be missing.

Universal web search and guaranteed executive email discovery are not part of the current implementation.

## 5. Pitch generation and Gmail

### Pitch prefill

- Company Lookup writes company, description, industry, recipient name, and email to session storage under founderflow-pitch-prefill.
- Assistant consumes and removes the one-use payload on entry, then populates fields.

### AI request

- Web UI calls /api/ai.
- Web API requires auth, validates fields, applies an in-memory limit of eight calls per user per minute, and forwards to AI_SERVICE_URL/generate.
- Request includes Authorization: Bearer AI_SERVICE_TOKEN when configured.
- FastAPI checks shared token when configured, validates with Pydantic, and runs compiled LangGraph.
- Generation node calls Groq using GROQ_MODEL or default openai/gpt-oss-20b, temperature 0.55.
- Model response must contain subject, body, and rationale. Prompt requests fewer than 150 words and forbids invented facts.

### Gmail handoff

- Requires subject and body; recipient is optional.
- Opens a blank window synchronously within the click handler to avoid popup blocking.
- Saves draft with status Opened in Gmail.
- Navigates the window to Gmail compose using view=cm, fs=1, su, body, optional to, and an authuser hint.
- No send API is called. Gmail sender identity depends on the user's Gmail configuration.

## 6. Other workflows

- **Startup form:** optional year is converted to number or omitted; verification checkbox maps to verified/unverified.
- **Save toggle:** API checks user/startup relation, then inserts/deletes; DB unique constraint prevents duplicates.
- **CSV import:** Papa Parse reads headers, requires name, maps snake_case fields to camelCase, validates URL/year, previews, then posts rows.
- **Metric creation:** validates metric type, value, and source; stores verification timestamp.
- **Night Vision:** preference is in browser local storage; no server round trip.

## 7. Key implementation files

- src/app/api/company-search/route.ts
- src/app/api/ai/route.ts
- src/app/api/startups/route.ts
- src/app/api/outreach/route.ts
- src/lib/auth.ts
- src/lib/schema.ts
- ai_service/main.py
- drizzle/0000_cultured_the_fury.sql
