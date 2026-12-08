"""Functions that call the local AI model (Ollama). No online AI APIs are used."""
import os
import re

import httpx

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://ollama:11434").rstrip("/")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:1.5b")
AI_TIMEOUT = float(os.getenv("AI_TIMEOUT", "120"))

SYSTEM_PROMPT = (
    "You are a concise writing assistant inside a notes app. "
    "Reply with only the requested text. No introductions, no explanations, no markdown."
)


class AIUnavailableError(Exception):
    """Raised when the AI cannot answer. The message is safe to show to users."""

    def __init__(self, message: str = "AI is currently unavailable. Your notes still work, please try again later."):
        super().__init__(message)
        self.message = message


async def ask_ai(prompt: str, max_tokens: int = 300, temperature: float = 0.3) -> str:
    payload = {
        "model": OLLAMA_MODEL,
        "system": SYSTEM_PROMPT,
        "prompt": prompt,
        "stream": False,
        "options": {"temperature": temperature, "num_predict": max_tokens},
    }
    try:
        async with httpx.AsyncClient(timeout=AI_TIMEOUT) as client:
            response = await client.post(f"{OLLAMA_URL}/api/generate", json=payload)
            if response.status_code == 404:
                raise AIUnavailableError(
                    f"The AI model '{OLLAMA_MODEL}' is not downloaded yet. "
                    f"Run: docker compose exec ollama ollama pull {OLLAMA_MODEL}"
                )
            response.raise_for_status()
            text = response.json().get("response", "").strip()
    except AIUnavailableError:
        raise
    except httpx.TimeoutException as exc:
        raise AIUnavailableError("The AI took too long to respond. Try again, or use a smaller model.") from exc
    except (httpx.HTTPError, ValueError) as exc:
        raise AIUnavailableError() from exc

    if not text:
        raise AIUnavailableError("The AI returned an empty answer. Please try again.")
    return text


async def check_ai() -> str:
    """Return 'ok', 'model_not_found' or 'unreachable' for the health check."""
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            response = await client.get(f"{OLLAMA_URL}/api/tags")
            response.raise_for_status()
            names = [m.get("name", "") for m in response.json().get("models", [])]
    except (httpx.HTTPError, ValueError):
        return "unreachable"
    wanted = OLLAMA_MODEL if ":" in OLLAMA_MODEL else f"{OLLAMA_MODEL}:latest"
    return "ok" if wanted in names else "model_not_found"


def _clean(text: str) -> str:
    """Remove wrapping quotes and common label prefixes the model may add."""
    text = text.strip().strip("\"'`").strip()
    return re.sub(r"^(title|summary|tags)\s*:\s*", "", text, flags=re.IGNORECASE).strip()


# ---------- AI features ----------

async def summarize(content: str) -> str:
    prompt = f"Summarize this note in 1 to 3 sentences:\n\n{content}"
    return _clean(await ask_ai(prompt, max_tokens=150))


async def suggest_title(content: str) -> str:
    prompt = f"Write a short title (max 8 words) for this note. Reply with the title only:\n\n{content}"
    title = _clean(await ask_ai(prompt, max_tokens=30)).splitlines()[0]
    return title.rstrip(".")[:255]


async def generate_tags(content: str) -> str:
    prompt = (
        "Suggest 3 to 5 single-word or two-word tags for this note. "
        f"Reply with the tags separated by commas only:\n\n{content}"
    )
    raw = _clean(await ask_ai(prompt, max_tokens=40))
    seen: list[str] = []
    for part in re.split(r"[,\n]", raw):
        tag = part.strip().lstrip("#-*0123456789. ").lower()
        if tag and tag not in seen:
            seen.append(tag)
    if not seen:
        raise AIUnavailableError("The AI could not suggest tags. Please try again.")
    return ", ".join(seen[:5])[:255]


async def improve_writing(content: str) -> str:
    prompt = (
        "Fix the grammar and spelling and make this note clearer. "
        f"Keep the meaning and the language. Reply with the improved note only:\n\n{content}"
    )
    return _clean(await ask_ai(prompt, max_tokens=600))


async def expand_note(content: str) -> str:
    prompt = (
        "Turn these short points into clear, full sentences. Do not invent new facts. "
        f"Reply with the expanded note only:\n\n{content}"
    )
    return _clean(await ask_ai(prompt, max_tokens=700, temperature=0.4))


async def answer_question(question: str, notes: list[tuple[str, str]]) -> str:
    """Bonus: answer a question using the content of saved notes."""
    context = "\n\n".join(f"Note: {title}\n{content[:1000]}" for title, content in notes)
    prompt = (
        "Answer the question using only the notes below. "
        "If the notes do not contain the answer, say you could not find it in the notes.\n\n"
        f"{context}\n\nQuestion: {question}"
    )
    return await ask_ai(prompt, max_tokens=300)
