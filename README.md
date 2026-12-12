# FounderFlow

FounderFlow helps you discover and research startups, save records, and prepare personalized outreach. Startup data is user supplied; the app does not fabricate a directory.

# Deployed URL:
https://founderflow-shak-ai.vercel.app/
## Run locally

1. Install Node.js 20.9+ and run `npm install`.
2. Create a PostgreSQL database in [Neon](https://neon.tech), copy its pooled connection string, and set it as `DATABASE_URL` in `.env.local`.
3. Copy `.env.example` to `.env.local`; set a random `AUTH_SECRET` and a random `AI_SERVICE_TOKEN`.
4. Run `npm run db:generate` then `npm run db:migrate`.
5. In a second terminal, create a Python virtual environment, install `requirements.txt`, then run `uvicorn ai_service.main:app --port 8000`. Set `GROQ_API_KEY` and optional `GROQ_MODEL` in that service's environment. The default is `openai/gpt-oss-20b`.
6. Run `npm run dev` and open http://localhost:3000.

Without `DATABASE_URL`, the app explains setup instead of claiming records were saved. Without Groq, AI generation explains how to configure it. Users manually review and send email in Gmail; opening compose never marks a message sent.

## Deploy

Import the repository into Vercel, set `DATABASE_URL`, `AUTH_SECRET`, `APP_URL`, `AI_SERVICE_URL`, and `AI_SERVICE_TOKEN` in project environment variables, deploy, then run database migrations against Neon. Deploy `ai_service` separately as a Python FastAPI service; configure the same `AI_SERVICE_TOKEN` and set `GROQ_API_KEY` and optional `GROQ_MODEL` there. Optionally set `APIFY_API_TOKEN` in Vercel to show up to eight Google search source links per company lookup; each search is capped at $0.01 and lead enrichment is disabled. Never commit the token. No Gmail API integration is required: Gmail compose is a manually reviewed, prefilled link.
