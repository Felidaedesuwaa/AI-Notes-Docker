"""FastAPI app and routes."""
import logging
import os
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import ai
from .database import database_is_up, get_db, init_db
from .models import Note
from .schemas import AIResult, AskRequest, NoteCreate, NoteOut, NoteUpdate

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(title="AI Notes API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:3000").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(ai.AIUnavailableError)
async def ai_unavailable_handler(_, exc: ai.AIUnavailableError):
    """Any AI failure becomes a friendly 503. Notes features keep working."""
    return JSONResponse(status_code=503, content={"detail": exc.message})


def get_note_or_404(note_id: int, db: Session) -> Note:
    note = db.get(Note, note_id)
    if note is None:
        raise HTTPException(status_code=404, detail="Note not found")
    return note


# ---------- Health ----------

@app.get("/api/health")
async def health():
    db_status = "ok" if database_is_up() else "unreachable"
    ai_status = await ai.check_ai()
    return {
        "status": "ok" if db_status == "ok" and ai_status == "ok" else "degraded",
        "database": db_status,
        "ai": ai_status,
        "model": ai.OLLAMA_MODEL,
    }


# ---------- Notes CRUD ----------

@app.get("/api/notes", response_model=list[NoteOut])
def list_notes(db: Session = Depends(get_db)):
    return db.scalars(select(Note).order_by(Note.created_at.desc(), Note.id.desc())).all()


@app.post("/api/notes", response_model=NoteOut, status_code=status.HTTP_201_CREATED)
def create_note(data: NoteCreate, db: Session = Depends(get_db)):
    note = Note(title=data.title.strip(), content=data.content.strip())
    db.add(note)
    db.commit()
    db.refresh(note)
    return note


@app.get("/api/notes/{note_id}", response_model=NoteOut)
def get_note(note_id: int, db: Session = Depends(get_db)):
    return get_note_or_404(note_id, db)


@app.put("/api/notes/{note_id}", response_model=NoteOut)
def update_note(note_id: int, data: NoteUpdate, db: Session = Depends(get_db)):
    note = get_note_or_404(note_id, db)
    if data.title is not None:
        note.title = data.title.strip()
    if data.content is not None:
        note.content = data.content.strip()
    db.commit()
    db.refresh(note)
    return note


@app.delete("/api/notes/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_note(note_id: int, db: Session = Depends(get_db)):
    db.delete(get_note_or_404(note_id, db))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------- AI features ----------

@app.post("/api/notes/{note_id}/summarize", response_model=NoteOut)
async def summarize_note(note_id: int, db: Session = Depends(get_db)):
    note = get_note_or_404(note_id, db)
    note.summary = await ai.summarize(note.content)
    db.commit()
    db.refresh(note)
    return note


@app.post("/api/notes/{note_id}/tags", response_model=NoteOut)
async def tag_note(note_id: int, db: Session = Depends(get_db)):
    note = get_note_or_404(note_id, db)
    note.tags = await ai.generate_tags(note.content)
    db.commit()
    db.refresh(note)
    return note


@app.post("/api/notes/{note_id}/title", response_model=AIResult)
async def title_note(note_id: int, db: Session = Depends(get_db)):
    note = get_note_or_404(note_id, db)
    return AIResult(result=await ai.suggest_title(note.content))


@app.post("/api/notes/{note_id}/improve", response_model=AIResult)
async def improve_note(note_id: int, db: Session = Depends(get_db)):
    note = get_note_or_404(note_id, db)
    return AIResult(result=await ai.improve_writing(note.content))


@app.post("/api/notes/{note_id}/expand", response_model=AIResult)
async def expand_note(note_id: int, db: Session = Depends(get_db)):
    note = get_note_or_404(note_id, db)
    return AIResult(result=await ai.expand_note(note.content))


@app.post("/api/ask", response_model=AIResult)
async def ask_your_notes(data: AskRequest, db: Session = Depends(get_db)):
    """Bonus: answer a question using the 15 newest notes."""
    notes = db.scalars(select(Note).order_by(Note.created_at.desc()).limit(15)).all()
    if not notes:
        raise HTTPException(status_code=400, detail="Write a note first, then ask questions about it.")
    answer = await ai.answer_question(data.question, [(n.title, n.content) for n in notes])
    return AIResult(result=answer)
