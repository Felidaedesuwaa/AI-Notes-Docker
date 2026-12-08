HEAD

# AI-Notes-Docker

An AI-powered notes app for creating, organizing, and searching notes, with tools to summarize, improve, expand, and tag your writing.

# AI Notes App

A Dockerized notes app with local AI (Ollama). Create, view, edit and delete notes, then use AI to summarize, title, tag, improve, or expand them. No paid or online AI APIs.

**Stack:** React (Vite) · FastAPI · PostgreSQL · Ollama · Docker Compose

## Quick start

1. Copy the environment file:
   ```bash
   cp .env.example .env        # Windows PowerShell: copy .env.example .env
   ```
2. Start everything:
   ```bash
   docker compose up --build
   ```
3. In a second terminal, download the AI model (only once, it is saved in a volume):
   ```bash
   docker compose exec ollama ollama pull qwen2.5:1.5b
   ```
4. Open:
   - App: http://localhost:3000
   - API docs: http://localhost:8000/docs
   - Health: http://localhost:8000/api/health

## Features

| AI feature             | Endpoint                         | Result                    |
| ---------------------- | -------------------------------- | ------------------------- |
| Summarize              | `POST /api/notes/{id}/summarize` | Saved to the note         |
| Generate tags          | `POST /api/notes/{id}/tags`      | Saved to the note         |
| Suggest title          | `POST /api/notes/{id}/title`     | Shown, one click to apply |
| Improve writing        | `POST /api/notes/{id}/improve`   | Shown, one click to apply |
| Expand note            | `POST /api/notes/{id}/expand`    | Shown, one click to apply |
| Ask your notes (bonus) | `POST /api/ask`                  | Shown                     |

## Architecture

```
browser :3000 -> frontend (nginx)
browser :8000 -> backend (FastAPI) -> db:5432 (PostgreSQL, volume pgdata)
                                   -> ollama:11434 (AI model, volume ollama_data)
```

The backend reaches other containers by service name (`db`, `ollama`). The browser calls the backend at `localhost:8000`.

## Useful commands

```bash
docker compose down            # stop (data is kept)
docker compose down -v         # stop AND delete data and model
docker compose logs -f backend # watch backend logs
```

## Troubleshooting

- **"AI model not downloaded"**: run step 3 above.
- **AI is slow**: use a smaller model, e.g. set `OLLAMA_MODEL=qwen2.5:0.5b` in `.env`, then pull it and run `docker compose up -d backend`.
- **Changed `VITE_API_URL`**: rebuild the frontend with `docker compose up --build frontend`.
- **Out of memory**: Docker Desktop > Settings > Resources > Memory, set at least 4 GB.
  2914c48 (Add AI notes app)
