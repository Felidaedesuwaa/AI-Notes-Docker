import { useState } from "react";
import { api } from "../api.js";
import { SparkIcon } from "./Icons.jsx";

export default function AskPanel({ notify }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!question.trim() || loading) return;
    setLoading(true);
    setAnswer("");
    try {
      const data = await api.ask(question.trim());
      setAnswer(data.result);
    } catch (err) {
      notify("error", err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="ask">
      <h1 className="note-title">Ask your notes</h1>
      <p className="note-meta">The AI answers using the content of your newest saved notes.</p>

      <form className="ask-form" onSubmit={handleSubmit}>
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g. What did I write about Docker volumes?"
          maxLength={500}
        />
        <button className="btn btn-primary" disabled={!question.trim() || loading}>
          {loading ? <span className="spinner" aria-hidden /> : <SparkIcon />} Ask
        </button>
      </form>

      {loading && <p className="ai-status">Reading your notes…</p>}
      {answer && (
        <div className="callout">
          <h2>Answer</h2>
          <p>{answer}</p>
        </div>
      )}
    </section>
  );
}
