"""Private LangGraph based pitch generation service for FounderFlow."""
import os
from typing import TypedDict
from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field, EmailStr
from langchain_groq import ChatGroq
from langgraph.graph import StateGraph, END

load_dotenv("ai_service/.env")
app = FastAPI(title="FounderFlow AI", docs_url=None, redoc_url=None)
SERVICE_TOKEN = os.getenv("AI_SERVICE_TOKEN", "")

class PitchRequest(BaseModel):
    recipient_name: str = Field(default="", max_length=120)
    recipient_email: EmailStr | None = None
    company: str = Field(min_length=1, max_length=160)
    description: str = Field(default="", max_length=4000)
    industry: str = Field(default="", max_length=120)
    purpose: str = Field(default="General networking", max_length=100)
    tone: str = Field(default="Professional", max_length=50)
    context: str = Field(default="", max_length=2000)

class State(TypedDict):
    request: dict
    result: dict

def generate(state: State) -> State:
    if not os.getenv("GROQ_API_KEY"):
        raise RuntimeError("GROQ_API_KEY is not configured on the AI service.")
    model = ChatGroq(model=os.getenv("GROQ_MODEL", "openai/gpt-oss-20b"), temperature=0.55)
    r = state["request"]
    prompt = f"""Write a concise, natural professional outreach email. Use only facts provided below. Never invent a relationship, user qualifications, company metrics, or achievements. If details are missing, stay general. Return ONLY valid JSON with keys subject, body, rationale.
Recipient: {r.get('recipient_name') or 'Founder'}
Company: {r['company']}
Company description (may be empty): {r.get('description') or 'Not provided'}
Industry (may be empty): {r.get('industry') or 'Not provided'}
Purpose: {r.get('purpose')}
Tone: {r.get('tone')}
User-provided context (may be empty): {r.get('context') or 'Not provided'}
Keep the email under 150 words, avoid generic AI intros and exaggerated claims."""
    response = model.invoke(prompt)
    import json
    raw = response.content if isinstance(response.content, str) else str(response.content)
    raw = raw.strip().removeprefix("```json").removesuffix("```").strip()
    parsed = json.loads(raw)
    return {"request": r, "result": {"subject": str(parsed["subject"]), "body": str(parsed["body"]), "rationale": str(parsed["rationale"])} }

graph = StateGraph(State)
graph.add_node("generate", generate)
graph.set_entry_point("generate")
graph.add_edge("generate", END)
workflow = graph.compile()

@app.get("/health")
async def health():
    return {"ok": True, "configured": bool(os.getenv("GROQ_API_KEY"))}

@app.post("/generate")
async def generate_pitch(body: PitchRequest, authorization: str | None = Header(default=None)):
    if SERVICE_TOKEN and authorization != f"Bearer {SERVICE_TOKEN}":
        raise HTTPException(status_code=401, detail="Unauthorized")
    try:
        return workflow.invoke({"request": body.model_dump(), "result": {}})["result"]
    except Exception as exc:
        message = str(exc)
        if "GROQ_API_KEY" in message:
            raise HTTPException(status_code=503, detail="Configure GROQ_API_KEY on the AI service.")
        raise HTTPException(status_code=502, detail="Pitch generation failed. Check the Groq configuration and try again.") from exc
