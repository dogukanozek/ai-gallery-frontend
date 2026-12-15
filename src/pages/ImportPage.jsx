export function ImportPage() {
  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Import from PC</h1>
          <p className="page-subtitle">
            Drag-and-drop, file picker, and recursive folder upload (Phase 2).
          </p>
        </div>
      </div>
      <div className="empty-state-card">
        <h2>Folder &amp; Photo Importer Coming in Phase 2</h2>
        <p>
          This workspace will scan local files and folders, compute SHA-256
          hashes client-side to skip duplicates, and stream uploads through a
          concurrency-limited queue.
        </p>
      </div>
    </section>
  );
}
