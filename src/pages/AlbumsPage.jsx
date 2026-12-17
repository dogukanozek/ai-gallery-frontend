import { useState } from "react";
import { resolveMediaUrl } from "../api/photos";
import {
  useAlbums,
  useCreateAlbum,
  useDeleteAlbum,
  useUpdateAlbum,
} from "../hooks/useAlbums";

export function AlbumsPage({ onOpenAlbum }) {
  const [newTitle, setNewTitle] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState("");

  const albumsQuery = useAlbums();
  const createAlbum = useCreateAlbum();
  const updateAlbum = useUpdateAlbum();
  const deleteAlbum = useDeleteAlbum();

  const albums =
    albumsQuery.data?.pages?.flatMap((page) => page.results || []) || [];

  const handleCreate = async (event) => {
    event.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    await createAlbum.mutateAsync({ title: trimmed });
    setNewTitle("");
  };

  const handleRenameSubmit = async (albumId) => {
    const trimmed = editingTitle.trim();
    if (!trimmed) return;
    await updateAlbum.mutateAsync({ albumId, payload: { title: trimmed } });
    setEditingId(null);
    setEditingTitle("");
  };

  const handleDelete = async (album) => {
    if (!window.confirm(`Delete album "${album.title}"? Photos remain in library.`)) {
      return;
    }
    await deleteAlbum.mutateAsync(album.id);
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Albums</h1>
          <p className="page-subtitle">
            Organize your library into custom collections.
          </p>
        </div>

        <form className="album-create-form" onSubmit={handleCreate}>
          <input
            type="text"
            className="text-input"
            placeholder="New album name..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            disabled={createAlbum.isPending}
          />
          <button
            type="submit"
            className="primary-btn"
            disabled={createAlbum.isPending || !newTitle.trim()}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            Create album
          </button>
        </form>
      </div>

      {albumsQuery.isLoading && (
        <div className="empty-state-card">Loading albums...</div>
      )}

      {!albumsQuery.isLoading && albums.length === 0 && (
        <div className="empty-state-card">
          <h2>No Albums Yet</h2>
          <p>
            Create an album above or select photos in the gallery to group them
            into a collection.
          </p>
        </div>
      )}

      {albums.length > 0 && (
        <div className="albums-grid">
          {albums.map((album) => {
            const isEditing = editingId === album.id;
            return (
              <div key={album.id} className="album-card">
                <div
                  className="album-cover"
                  onClick={() => onOpenAlbum(album)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") onOpenAlbum(album);
                  }}
                >
                  {album.cover_thumb_300_url ? (
                    <img
                      src={resolveMediaUrl(album.cover_thumb_300_url)}
                      alt={album.title}
                      className="album-cover-img"
                    />
                  ) : (
                    <div className="album-cover-empty">
                      <svg
                        width="28"
                        height="28"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="3" y="3" width="18" height="18" rx="3" />
                        <circle cx="8.5" cy="8.5" r="1.5" />
                        <path d="M21 15l-5-5L5 21" />
                      </svg>
                      <span>Empty album</span>
                    </div>
                  )}

                  <span className="album-count-pill">{album.photo_count}</span>

                  <div className="album-hover-actions">
                    <button
                      type="button"
                      className="album-overlay-btn"
                      title="Rename album"
                      aria-label={`Rename ${album.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingId(album.id);
                        setEditingTitle(album.title);
                      }}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      className="album-overlay-btn album-overlay-btn-danger"
                      title="Delete album"
                      aria-label={`Delete ${album.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(album);
                      }}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                        <path d="M10 11v6M14 11v6" />
                      </svg>
                    </button>
                  </div>
                </div>

                <div className="album-card-body">
                  {isEditing ? (
                    <div className="album-rename-row">
                      <input
                        type="text"
                        className="text-input"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        autoFocus
                      />
                      <button
                        type="button"
                        className="primary-btn"
                        onClick={() => handleRenameSubmit(album.id)}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="album-card-title" title={album.title}>
                        {album.title}
                      </div>
                      <div className="album-card-meta">
                        {album.photo_count}{" "}
                        {album.photo_count === 1 ? "item" : "items"}
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
