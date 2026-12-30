export default function AgentLoop() {
  return (
    <div className="loop" aria-hidden="true">
      {["plan", "act", "observe"].map((step, i) => (
        <i key={step} style={{ animationDelay: `${i}s` }}>{step}</i>
      ))}
    </div>
  );
}