# FounderFlow — Technical Requirement Document

**Version:** 1.0 · **Status:** As-built baseline · **Date:** 2026-12-11

## 1. Purpose and scope

This document records the technical requirements and implementation baseline for FounderFlow, a startup research and AI-assisted outreach application. It describes what is implemented and deployed today.

The product supports account registration and sign-in, startup directory and company research, saved startups, sourced metrics, CSV import, outreach drafts, an AI pitch assistant, Gmail compose handoff, settings, author information, and Night Vision.

FounderFlow does not send email. The user reviews and sends any message through Gmail.

## 2. Runtime and technology

| Area | Requirement / implementation |
|---|---|
| Web runtime | Node.js 20.9+; Next.js App Router, React, TypeScript |
| UI | Tailwind CSS 4, Lucide icons, responsive application shell |
| Authentication | Gmail-only registration; bcrypt password hashes; HS256 JWT in HTTP-only cookie |
| Database | Neon PostgreSQL; Neon serverless driver; Drizzle ORM and SQL migrations |
| AI service | Python 3.12+; FastAPI; Pydantic; LangGraph; langchain-groq |
| Email | Gmail compose URL opened by the browser; no Gmail API or automatic sending |
| Hosting | Web app on Vercel; FastAPI AI service deployed separately on Vercel |
| Research sources | Wikidata Action API, publicly reachable HTTPS company pages, and optional Apify Google Search results |

## 3. Functional requirements

1. Users can register with a Gmail address and password of at least 10 characters, log in, retrieve their session user, and log out.
2. Authenticated users can create startup records, search/filter the directory, view profiles, save/unsave records, import CSV, and add sourced metrics.
3. Users can search public company records by company name or website domain. When `APIFY_API_TOKEN` is configured, the search can also return up to eight public web result links with a per-search spend cap of USD 0.01. Lead enrichment is disabled. Results expose sources and only show email addresses listed by a source.
4. Users can prefill the assistant from a founder record, set recipient/company/purpose/tone/context, generate a subject and message, edit/copy/save the draft, and open Gmail.
5. Outreach history supports status changes and deletion.
6. Users can set a preferred Gmail identity and toggle Night Vision.

## 4. Quality and operational requirements

- Authentication cookies are HTTP-only, Secure in production, SameSite=Lax, and expire after seven days.
- Passwords are hashed; plaintext passwords are never persisted.
- Groq credentials are server-side on the AI service. The web server calls FastAPI using a shared service token.
- Company and contact claims retain source URLs. Unknown data remains unknown; the app must not invent executive emails or company facts.
- External requests use finite timeouts. The AI proxy timeout is 45 seconds; company-site requests are bounded.
- Database changes are versioned in the Drizzle migration directory and applied with the migration script.
- The AI path returns actionable errors when service configuration is missing or an upstream dependency fails.

## 5. Configuration

Configure secrets as server-side environment variables; never commit them.

| Variable | Used by | Purpose |
|---|---|---|
| DATABASE_URL | Web | Neon pooled PostgreSQL connection |
| DATABASE_URL_UNPOOLED | Tooling, if configured | Direct database connection |
| AUTH_SECRET | Web | JWT signing key |
| APP_URL | Web/deployment | Public app origin |
| AI_SERVICE_URL | Web | FastAPI base URL |
| AI_SERVICE_TOKEN | Web and AI service | Shared bearer token |
| GROQ_API_KEY | AI service only | Groq model access |
| GROQ_MODEL | AI service | Optional model override |

## 6. Security and trust

- Browser code must not receive database credentials, AUTH_SECRET, AI_SERVICE_TOKEN, or GROQ_API_KEY.
- Company-site requests are server-side, HTTPS-only, time-bounded, and reject common private/local host ranges.
- AI prompts may use only supplied facts and must not invent relationships, qualifications, metrics, or achievements.
- Gmail handoff opens a draft only. “Opened in Gmail” is not a sent status.
- Generic company contact addresses must not be presented as direct executive emails.

## 7. Known constraints

- Research coverage depends on Wikidata records, reachable official company websites, and optional search results. Some companies have sparse records; some sites block automated requests. Web search surfaces links for review; it does not guarantee executive contacts.
- Universal web search, guaranteed local-company discovery, and verified executive email discovery are not implemented.
- Startup, founder, contact, and metric rows are global/shared in the current schema. Saved items and outreach history are user-scoped.
- AI rate limiting is an in-memory counter per web process, not a distributed quota.
- Gmail status records the user's compose action, not whether Gmail loaded or a message was sent.
