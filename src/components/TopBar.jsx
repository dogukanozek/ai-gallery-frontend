export function TopBar({
  healthQuery,
  searchQuery,
  searchMode,
  onSearchModeChange,
  onSearchChange,
  onNavigateImport,
}) {
  const { data, isLoading, isError } = healthQuery;

  let badgeClass = "status-badge status-loading";
  let badgeLabel = "Checking API...";

  if (!isLoading) {
    if (isError || data?.status !== "ok") {
      badgeClass = "status-badge status-error";
      badgeLabel = "Backend Offline";
    } else {
      badgeClass = "status-badge status-ok";
      badgeLabel = "API Connected";
    }
  }

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="brand">
          <span className="brand-dot" aria-hidden="true" />
          <span className="brand-title">AI Gallery</span>
        </div>
        <div className="search-bar-group">
          <select
            className="select-input search-mode-select"
            value={searchMode}
            onChange={(e) => onSearchModeChange(e.target.value)}
            aria-label="Search mode"
          >
            <option value="keyword">Keyword / OCR</option>
            <option value="semantic">Semantic AI</option>
          </select>
          <input
            type="search"
            className="search-input"
            placeholder={
              searchMode === "semantic"
                ? 'Describe a scene (e.g. "night street", "beach sunset")...'
                : "Search filename, folder path, or OCR text..."
            }
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search photos"
          />
        </div>
      </div>

      <div className="topbar-right">
        <span
          className={badgeClass}
          title={
            data?.services
              ? `DB: ${data.services.database} | pgvector: ${data.services.pgvector} | Redis: ${data.services.redis}`
              : "Backend connectivity status"
          }
        >
          <span className="status-indicator" aria-hidden="true" />
          {badgeLabel}
        </span>
        <button
          type="button"
          className="primary-btn"
          onClick={onNavigateImport}
        >
          + Import Photos
        </button>
      </div>
    </header>
  );
}
