export function PeoplePage() {
  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">People</h1>
          <p className="page-subtitle">
            Face clustering and multi-person filtering (Phase 6).
          </p>
        </div>
      </div>
      <div className="empty-state-card">
        <h2>Face Recognition Coming in Phase 6</h2>
        <p>
          Detected faces and named person clusters will appear here once the
          pluggable AI pipeline and face analyzer adapter are connected.
        </p>
      </div>
    </section>
  );
}
