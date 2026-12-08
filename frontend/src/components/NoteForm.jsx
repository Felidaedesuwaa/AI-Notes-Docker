import { useState } from "react";

export default function NoteForm({ note, onSave, onCancel }) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [saving, setSaving] = useState(false);

  const canSave = title.trim() && content.trim() && !saving;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!canSave) return;
    setSaving(true);
    try {
      await onSave({ title: title.trim(), content: content.trim() });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="editor" onSubmit={handleSubmit}>
      <input
        className="editor-title"
        placeholder="Note title"
        value={title}
        maxLength={255}
        onChange={(e) => setTitle(e.target.value)}
        autoFocus
      />
      <textarea
        className="editor-content"
        placeholder="Start writing. You can use AI tools after you save."
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <div className="actions">
        <button type="submit" className="btn btn-primary" disabled={!canSave}>
          {saving ? "Saving…" : note ? "Save changes" : "Create note"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
