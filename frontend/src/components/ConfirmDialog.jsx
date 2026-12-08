import { useEffect } from "react";

export default function ConfirmDialog({ title, message, confirmLabel, onConfirm, onCancel }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div className="overlay" onClick={onCancel}>
      <div className="dialog" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <p>{message}</p>
        <div className="actions">
          <button className="btn btn-danger-solid" onClick={onConfirm} autoFocus>
            {confirmLabel}
          </button>
          <button className="btn btn-ghost" onClick={onCancel}>
            Keep note
          </button>
        </div>
      </div>
    </div>
  );
}
