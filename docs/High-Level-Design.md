# FounderFlow — High-Level Design

**Version:** 1.0 · **Status:** As-built baseline · **Date:** 2026-12-11

## 1. Architecture summary

FounderFlow is a browser application backed by Next.js route handlers and Neon PostgreSQL. A separate FastAPI service runs a LangGraph workflow that calls Groq for structured email drafts. Public company lookup uses Wikidata and, when available, public HTTPS company pages and capped Apify Google search results. Search results are source links for human review; lead enrichment stays disabled.

~~~mermaid
flowchart LR
  U[User browser] --> UI[Next.js UI on Vercel]
  UI -->|HTTPS and session cookie| API[Next.js API routes]
  API --> DB[(Neon PostgreSQL)]
  API -->|Company search| WD[Wikidata Action API]
  API -->|Bounded HTTPS requests| WEB[Official company pages]
  API -->|Optional public search links| APIFY[Apify Google Search Scraper]
  API -->|Bearer service token| AI[FastAPI on Vercel]
  AI --> LG[LangGraph pitch workflow]
  LG --> GROQ[Groq chat model]
  UI -->|Prefilled compose URL; user reviews/sends| GMAIL[Gmail]
~~~

## 2. Components

### Browser UI

Next.js App Router pages provide landing/authentication, authenticated workspace, company lookup, startup directory/profile, saved list, assistant, outreach, import, settings, About Author, and Night Vision.

### Web API

Next.js route handlers validate requests, verify session cookies, perform database operations, call research sources, and proxy AI requests. Service credentials remain server-side.

### Database

Neon PostgreSQL stores users, shared startup/founder/contact/metric records, saved relations, and user-owned outreach history. Drizzle defines schema and migrations.

### AI service

FastAPI validates pitch requests. A compiled LangGraph workflow has a generation node that calls Groq and returns subject, body, and rationale.

### External handoffs

- Wikidata and official public company pages provide structured research data. Optional Apify results expand coverage with source links, with lead enrichment disabled.
- Gmail opens a prefilled compose page. FounderFlow does not use Gmail OAuth and does not send mail.

## 3. Principal flows

### Authentication

1. Browser submits registration/login to a Next.js auth route.
2. Route validates input and stores/compares a bcrypt hash.
3. Server signs a seven-day HS256 JWT and sets founderflow_session as an HTTP-only cookie.
4. Protected API routes verify the cookie and use its subject as user ID.

### Search to pitch

1. UI requests /api/company-search?q=....
2. Server searches Wikidata, filters company entities, retrieves linked people, may inspect public company pages, and optionally requests one capped, non-enrichment Apify search.
3. UI renders facts and sources. Pitch handoff stores selected facts in session storage and navigates to assistant.
4. Assistant calls /api/ai; web route authenticates and forwards to FastAPI with bearer token.
5. FastAPI/LangGraph calls Groq and returns subject/body/rationale.
6. User edits and saves; Gmail handoff opens compose after a user click.

### Persistence

Next.js routes use Drizzle and the Neon serverless driver. Startup creation can add founder/contact records. Saved and outreach routes enforce user ownership.

## 4. Deployment topology

- Web: https://founderflow-shak-ai.vercel.app
- AI service: https://founderflow-ai-shak-ai.vercel.app
- Database: Neon PostgreSQL; connection string is server-only.
- AI service receives GROQ_API_KEY; web receives AI_SERVICE_URL and matching AI_SERVICE_TOKEN.

## 5. Failure behavior

- Missing/invalid session: protected endpoints return 401.
- Invalid input: validation returns 400.
- Database unavailable: data endpoints return a service error, not false success.
- AI service missing: 503; unreachable AI service: 502.
- Upstream research unavailable: controlled error or empty result. Empty results do not prove no public data exists.

## 6. Security and trust boundaries

- Browser-to-web uses HTTPS in production; session cookie is HTTP-only, Secure in production, SameSite=Lax.
- Web-to-AI uses a private bearer token; Groq key remains on AI service.
- Browser never receives database credentials, AUTH_SECRET, AI_SERVICE_TOKEN, or GROQ_API_KEY.
- Company-site fetch is HTTPS-only, bounded, and rejects common private/local address ranges.
- AI prompt forbids fabricated relationship, qualifications, metrics, and achievements.
- Email is never sent by the system.
