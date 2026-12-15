export function GalleryPage({ healthQuery, onGoImport }) {
  const { data, isLoading, isError, error, refetch } = healthQuery;

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Photos</h1>
          <p className="page-subtitle">
            Single-user local workspace — Phase 1 skeleton ready.
          </p>
        </div>
        <button type="button" className="secondary-btn" onClick={() => refetch()}>
          Refresh Health
        </button>
      </div>

      <div className="empty-state-card">
        <h2>Gallery Shell Connected</h2>
        <p>
          The frontend shell and Django REST API are wired up without login or
          session cookies. Photo upload and EXIF/WebP processing arrive in Phase 2,
          and the virtualized timeline grid arrives in Phase 3.
        </p>

        <div className="health-summary">
          {isLoading && <p>Checking backend health at /api/health/...</p>}
          {isError && (
            <p className="text-error">
              Could not reach backend: {error?.message || "Unknown error"}
            </p>
          )}
          {data && (
            <pre className="health-json">{JSON.stringify(data, null, 2)}</pre>
          )}
        </div>

        <button type="button" className="primary-btn" onClick={onGoImport}>
          Open Import Workspace
        </button>
      </div>
    </section>
  );
}
