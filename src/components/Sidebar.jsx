const NAV_ITEMS = [
  { id: "gallery", label: "Photos" },
  { id: "albums", label: "Albums" },
  { id: "people", label: "People" },
  { id: "similar", label: "Similar Frames" },
  { id: "import", label: "Import from PC" },
];

export function Sidebar({ activePage, onSelectPage, healthData }) {
  return (
    <aside className="sidebar" aria-label="Main navigation">
      <nav className="sidebar-nav">
        <div className="sidebar-section-label">Library</div>
        {NAV_ITEMS.map((item) => {
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${isActive ? "nav-item-active" : ""}`}
              onClick={() => onSelectPage(item.id)}
            >
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="system-card">
          <div className="system-card-title">System Services</div>
          <div className="system-row">
            <span>Mode</span>
            <span>{healthData?.mode || "local"}</span>
          </div>
          <div className="system-row">
            <span>PostgreSQL</span>
            <span>{healthData?.services?.database || "unknown"}</span>
          </div>
          <div className="system-row">
            <span>pgvector</span>
            <span>{healthData?.services?.pgvector || "unknown"}</span>
          </div>
          <div className="system-row">
            <span>Redis</span>
            <span>{healthData?.services?.redis || "unknown"}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
