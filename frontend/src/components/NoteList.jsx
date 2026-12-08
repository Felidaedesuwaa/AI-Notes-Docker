import { PlusIcon, SearchIcon } from "./Icons.jsx";
import { formatDate } from "../utils.js";

export default function NoteList({ notes, selectedId, search, onSearch, onSelect, onNew, loading }) {
  return (
    <>
      <button className="btn btn-primary btn-block" onClick={onNew}>
        <PlusIcon /> New note
      </button>

      <label className="search">
        <SearchIcon />
        <input
          type="search"
          placeholder="Search notes"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          aria-label="Search notes"
        />
      </label>

      <ul className="note-list">
        {loading && <li className="list-hint">Loading notes…</li>}
        {!loading && notes.length === 0 && (
          <li className="list-hint">{search ? "No notes match your search." : "No notes yet. Create your first one."}</li>
        )}
        {notes.map((note) => (
          <li key={note.id}>
            <button
              className={`note-item ${note.id === selectedId ? "active" : ""}`}
              onClick={() => onSelect(note.id)}
            >
              <span className="note-item-title">{note.title}</span>
              <span className="note-item-preview">{note.summary || note.content}</span>
              <span className="note-item-date">{formatDate(note.created_at)}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
