const AI_TEXT = {
  ok: "AI ready",
  model_not_found: "AI model not downloaded",
  unreachable: "AI offline",
};

export default function StatusPill({ health }) {
  if (!health) {
    return <div className="status status-warn">Checking services…</div>;
  }
  const dbOk = health.database === "ok";
  const aiOk = health.ai === "ok";
  return (
    <div className="status-group">
      <div className={`status ${dbOk ? "status-ok" : "status-bad"}`}>
        {dbOk ? "Database connected" : "Database offline"}
      </div>
      <div className={`status ${aiOk ? "status-ok" : "status-warn"}`} title={`Model: ${health.model}`}>
        {AI_TEXT[health.ai] ?? "AI unknown"}
      </div>
    </div>
  );
}
