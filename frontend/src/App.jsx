import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./api.js";
import AskPanel from "./components/AskPanel.jsx";
import ConfirmDialog from "./components/ConfirmDialog.jsx";
import { SparkIcon } from "./components/Icons.jsx";
import NoteForm from "./components/NoteForm.jsx";
import NoteList from "./components/NoteList.jsx";
import NoteView from "./components/NoteView.jsx";
import StatusPill from "./components/StatusPill.jsx";

export default function App() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [mode, setMode] = useState("view"); // view | new | edit | ask
  const [search, setSearch] = useState("");
  const [health, setHealth] = useState(null);
  const [toast, setToast] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const notify = useCallback((type, message) => setToast({ type, message, id: Date.now() }), []);

  // Auto-hide toast
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Load notes once
  useEffect(() => {
    api
      .listNotes()
      .then((data) => {
        setNotes(data);
        if (data.length > 0) setSelectedId(data[0].id);
      })
      .catch((err) => notify("error", err.message))
      .finally(() => setLoading(false));
  }, [notify]);

  // Poll service health
  useEffect(() => {
    const check = () => api.health().then(setHealth).catch(() => setHealth({ database: "unreachable", ai: "unreachable", model: "-" }));
    check();
    const timer = setInterval(check, 20000);
    return () => clearInterval(timer);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter((n) => `${n.title} ${n.content} ${n.tags ?? ""}`.toLowerCase().includes(q));
  }, [notes, search]);

  const selected = notes.find((n) => n.id === selectedId) ?? null;

  const replaceNote = (updated) => setNotes((list) => list.map((n) => (n.id === updated.id ? updated : n)));

  async function handleSave(data) {
    try {
      if (mode === "edit" && selected) {
        const updated = await api.updateNote(selected.id, data);
        replaceNote(updated);
        notify("success", "Changes saved");
      } else {
        const created = await api.createNote(data);
        setNotes((list) => [created, ...list]);
        setSelectedId(created.id);
        notify("success", "Note created");
      }
      setMode("view");
    } catch (err) {
      notify("error", err.message);
      throw err;
    }
  }

  async function handleDelete() {
    setConfirmDelete(false);
    try {
      await api.deleteNote(selected.id);
      const remaining = notes.filter((n) => n.id !== selected.id);
      setNotes(remaining);
      setSelectedId(remaining[0]?.id ?? null);
      notify("success", "Note deleted");
    } catch (err) {
      notify("error", err.message);
    }
  }

  function openNote(id) {
    setSelectedId(id);
    setMode("view");
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <SparkIcon />
          </span>
          <span className="brand-name">Notes with AI</span>
        </div>

        <NoteList
          notes={filtered}
          selectedId={mode === "view" || mode === "edit" ? selectedId : null}
          search={search}
          onSearch={setSearch}
          onSelect={openNote}
          onNew={() => setMode("new")}
          loading={loading}
        />

        <div className="sidebar-footer">
          <button className={`btn btn-ghost btn-block ${mode === "ask" ? "is-on" : ""}`} onClick={() => setMode("ask")}>
            <SparkIcon /> Ask your notes
          </button>
          <StatusPill health={health} />
        </div>
      </aside>

      <main className="main">
        {mode === "ask" && <AskPanel notify={notify} />}

        {mode === "new" && (
          <>
            <h1 className="note-title">New note</h1>
            <NoteForm onSave={handleSave} onCancel={() => setMode("view")} />
          </>
        )}

        {mode === "edit" && selected && (
          <>
            <h1 className="note-title">Edit note</h1>
            <NoteForm key={selected.id} note={selected} onSave={handleSave} onCancel={() => setMode("view")} />
          </>
        )}

        {mode === "view" && selected && (
          <NoteView
            key={selected.id}
            note={selected}
            onEdit={() => setMode("edit")}
            onDelete={() => setConfirmDelete(true)}
            onChange={replaceNote}
            notify={notify}
          />
        )}

        {mode === "view" && !selected && !loading && (
          <div className="empty">
            <h1>Your notes live here</h1>
            <p>Write a note, then let the AI summarize it, tag it, or tighten the writing.</p>
            <button className="btn btn-primary" onClick={() => setMode("new")}>
              Write your first note
            </button>
          </div>
        )}
      </main>

      {confirmDelete && selected && (
        <ConfirmDialog
          title="Delete this note?"
          message={`"${selected.title}" will be permanently deleted. This can't be undone.`}
          confirmLabel="Delete note"
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      )}

      {toast && (
        <div key={toast.id} className={`toast toast-${toast.type}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}
