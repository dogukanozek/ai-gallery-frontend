export function SelectionToolbar({
  selectedCount,
  onSelectAll,
  onClear,
  onFavorite,
  onUnfavorite,
  onAddToAlbum,
  onDelete,
  isBusy,
}) {
  if (selectedCount === 0) return null;

  return (
    <div className="selection-toolbar">
      <div className="selection-info">
        <strong>{selectedCount}</strong> selected
      </div>
      <div className="selection-actions">
        <button
          type="button"
          className="secondary-btn"
          disabled={isBusy}
          onClick={onSelectAll}
        >
          Select All Loaded
        </button>
        <button
          type="button"
          className="secondary-btn"
          disabled={isBusy}
          onClick={onFavorite}
        >
          ★ Favorite
        </button>
        <button
          type="button"
          className="secondary-btn"
          disabled={isBusy}
          onClick={onUnfavorite}
        >
          ☆ Unfavorite
        </button>
        <button
          type="button"
          className="primary-btn"
          disabled={isBusy}
          onClick={onAddToAlbum}
        >
          + Add to Album
        </button>
        <button
          type="button"
          className="danger-btn"
          disabled={isBusy}
          onClick={onDelete}
        >
          Delete
        </button>
        <button
          type="button"
          className="secondary-btn"
          disabled={isBusy}
          onClick={onClear}
        >
          Clear
        </button>
      </div>
    </div>
  );
}
