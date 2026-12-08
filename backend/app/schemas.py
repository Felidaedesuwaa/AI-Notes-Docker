"""Request and response shapes (validated by Pydantic)."""
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class NoteCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    content: str = Field(min_length=1)


class NoteUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    content: str | None = Field(default=None, min_length=1)


class NoteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    content: str
    summary: str | None
    tags: str | None
    created_at: datetime
    updated_at: datetime


class AIResult(BaseModel):
    result: str


class AskRequest(BaseModel):
    question: str = Field(min_length=1, max_length=500)
