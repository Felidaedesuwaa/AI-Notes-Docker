import { useState } from "react";
import { api } from "../api.js";
import { formatDate, splitTags } from "../utils.js";
import { CheckIcon, EditIcon, SparkIcon, TrashIcon } from "./Icons.jsx";

const AI_ACTIONS = [
  { key: "summarize", label: "Summarize", run: api.summarize, saves: true, done: "Summary saved" },
  { key: "title", label: "Suggest title", run: api.suggestTitle },
  { key: "tags", label: "Generate tags", run: api.generateTags, saves: true, done: "Tags saved" },
  { key: "improve", label: "Improve writing", run: api.improveWriting },
  { key: "expand", label: "Expand note", run: api.expandNote },
];

const SUGGESTION_LABEL = {
  title: "Suggested title",
  improve: "Improved version",
  expand: "Expanded version",
};

export default function NoteView({ note, onEdit, onDelete, onChange, notify }) {
  const [busy, setBusy] = useState(null);
  const [suggestion, setSuggestion] = useState(null); // { kind, text }
  const [toolsOpen, setToolsOpen] = useState(false);

  async function runAI(action) {
    setBusy(action.key);
    setSuggestion(null);
    try {
      const data = await action.run(note.id);
      if (action.saves) {
        onChange(data);
        notify("success", action.done);
      } else {
        setSuggestion({ kind: action.key, text: data.result });
      }
    } catch (err) {
      notify("error", err.message);
    } finally {
      setBusy(null);
    }
  }

  async function applySuggestion() {
    const field = suggestion.kind === "title" ? "title" : "content";
    try {
      const updated = await api.updateNote(note.id, { [field]: suggestion.text });
      onChange(updated);
      setSuggestion(null);
      notify("success", "Note updated");
    } catch (err) {
      notify("error", err.message);
    }
  }

  const tags = splitTags(note.tags);

  return (
    <article className="note">
      <header className="note-header">
        <div>
          <h1 className="note-title">{note.title}</h1>
          <p className="note-meta">
            Created {formatDate(note.created_at)}
            {note.updated_at !== note.created_at && ` · Edited ${formatDate(note.updated_at)}`}
          </p>
        </div>
        <div className="actions">
          <button className="btn btn-edit" onClick={onEdit}>
            <EditIcon /> Edit
          </button>
          <button className="btn btn-delete" onClick={onDelete}>
            <TrashIcon /> Delete
          </button>
        </div>
      </header>

      {tags.length > 0 && (
        <ul className="tags">
          {tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      )}

      {note.summary && (
        <section className="callout">
          <h2>Summary</h2>
          <p>{note.summary}</p>
        </section>
      )}

      <p className="note-body">{note.content}</p>

      <aside className={`ai-dock ${toolsOpen ? "is-open" : ""}`} aria-label="AI tools">
        <div className="ai-popover">
          <div className="ai-popover-heading"><SparkIcon /> AI tools</div>
          <div className="ai-tools-list">
            {AI_ACTIONS.map((action) => (
              <button
                key={action.key}
                className="btn btn-ai"
                disabled={busy !== null}
                onClick={() => runAI(action)}
              >
                {busy === action.key ? <span className="spinner" aria-hidden /> : null}
                {action.label}
              </button>
            ))}
          </div>
        </div>
        <button className="ai-dock-trigger" aria-label="Toggle AI tools" aria-expanded={toolsOpen} onClick={() => setToolsOpen((open) => !open)}><SparkIcon /><span>AI</span></button>
      </aside>

      {busy && <p className="ai-status">The AI is working on it. This can take several seconds…</p>}

      {suggestion && (
        <div className="suggestion">
          <h2>{SUGGESTION_LABEL[suggestion.kind]}</h2>
          <p>{suggestion.text}</p>
          <div className="actions">
            <button className="btn btn-primary" onClick={applySuggestion}>
              <CheckIcon /> {suggestion.kind === "title" ? "Use this title" : "Replace note content"}
            </button>
            <button className="btn btn-ghost" onClick={() => setSuggestion(null)}>
              Dismiss
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
