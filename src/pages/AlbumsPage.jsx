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
            + Create Album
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
                    <div className="album-cover-empty">Empty Album</div>
                  )}
                </div>

                <div className="album-card-body">
                  {isEditing ? (
                    <div className="album-rename-row">
                      <input
                        type="text"
                        className="text-input"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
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
                      <div className="album-card-title">{album.title}</div>
                      <div className="album-card-meta">
                        {album.photo_count} photo(s)
                      </div>
                      <div className="album-card-actions">
                        <button
                          type="button"
                          className="secondary-btn"
                          onClick={() => onOpenAlbum(album)}
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          className="secondary-btn"
                          onClick={() => {
                            setEditingId(album.id);
                            setEditingTitle(album.title);
                          }}
                        >
                          Rename
                        </button>
                        <button
                          type="button"
                          className="danger-btn"
                          onClick={() => handleDelete(album)}
                        >
                          Delete
                        </button>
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
