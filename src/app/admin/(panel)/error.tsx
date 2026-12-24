"use client";

export default function PanelError({ reset }: { reset: () => void }) {
  return (
    <div className="empty">
      <h1>This panel did not load</h1>
      <p>The data could not be read. The server log has the details.</p>
      <button className="btn" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
