const BASE = `${import.meta.env.VITE_API_URL || "http://localhost:8000"}/api`;

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch {
    throw new Error("Can't reach the server. Check that the backend container is running.");
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(typeof data?.detail === "string" ? data.detail : "Something went wrong. Please try again.");
  }
  return data;
}

const post = (path, body) => request(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });

export const api = {
  health: () => request("/health"),
  listNotes: () => request("/notes"),
  createNote: (data) => post("/notes", data),
  updateNote: (id, data) => request(`/notes/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteNote: (id) => request(`/notes/${id}`, { method: "DELETE" }),

  // AI features
  summarize: (id) => post(`/notes/${id}/summarize`),
  generateTags: (id) => post(`/notes/${id}/tags`),
  suggestTitle: (id) => post(`/notes/${id}/title`),
  improveWriting: (id) => post(`/notes/${id}/improve`),
  expandNote: (id) => post(`/notes/${id}/expand`),
  ask: (question) => post("/ask", { question }),
};
