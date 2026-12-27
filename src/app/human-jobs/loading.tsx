// Shown instantly in the content area while a Human Advantage page loads; the menu on the right stays in place.
export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite" className="ha" style={{ padding: 0 }}>
      <div className="nav-progress on" aria-hidden="true" />
      <span className="sr-only">Loading…</span>
      <div className="ha-skel" style={{ height: 14, width: 90 }} />
      <div className="ha-skel" style={{ height: 40, width: '46%' }} />
      <div className="ha-skel" style={{ height: 18, width: '64%' }} />
      <div className="ha-cards">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="ha-skel" />
        ))}
      </div>
    </div>
  );
}
