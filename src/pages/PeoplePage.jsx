import { useState } from "react";
import { resolveMediaUrl } from "../api/photos";
import {
  useMergePeople,
  usePeople,
  useReclusterPeople,
  useRenamePerson,
} from "../hooks/usePeople";

export function PeoplePage({ onFilterPhotosByPeople }) {
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [editingPerson, setEditingPerson] = useState(null);
  const [nameInput, setNameInput] = useState("");

  const peopleQuery = usePeople();
  const renamePerson = useRenamePerson();
  const mergePeople = useMergePeople();
  const reclusterPeople = useReclusterPeople();

  const people =
    peopleQuery.data?.pages?.flatMap((page) => page.results || []) || [];

  const toggleSelect = (personId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(personId)) {
        next.delete(personId);
      } else {
        next.add(personId);
      }
      return next;
    });
  };

  const handleOpenRename = (person) => {
    setEditingPerson(person);
    setNameInput(person.name || "");
  };

  const handleRenameSubmit = async (event) => {
    event.preventDefault();
    if (!editingPerson) return;
    await renamePerson.mutateAsync({
      clusterId: editingPerson.id,
      name: nameInput.trim() || null,
    });
    setEditingPerson(null);
    setNameInput("");
  };

  const handleFilterTogether = () => {
    const picked = people.filter((p) => selectedIds.has(p.id));
    if (picked.length > 0) {
      onFilterPhotosByPeople(picked);
    }
  };

  const handleMergeSelected = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length < 2) return;
    if (
      !window.confirm(
        `Merge ${ids.length} selected person clusters into one person?`
      )
    ) {
      return;
    }
    const [targetClusterId, ...sourceClusterIds] = ids;
    await mergePeople.mutateAsync({ targetClusterId, sourceClusterIds });
    setSelectedIds(new Set());
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">People</h1>
          <p className="page-subtitle">
            Automatically grouped faces. Select one or more people to view
            photos where they appear together.
          </p>
        </div>

        <div className="people-header-actions">
          <button
            type="button"
            className="secondary-btn"
            disabled={reclusterPeople.isPending}
            onClick={() => reclusterPeople.mutate({})}
            title="Re-group unnamed faces using the current similarity threshold while keeping named people"
          >
            {reclusterPeople.isPending ? "Re-clustering..." : "Re-cluster Faces"}
          </button>
          {selectedIds.size > 0 && (
            <>
              <button
                type="button"
                className="primary-btn"
                onClick={handleFilterTogether}
              >
                Photos Together ({selectedIds.size})
              </button>
              {selectedIds.size >= 2 && (
                <button
                  type="button"
                  className="secondary-btn"
                  disabled={mergePeople.isPending}
                  onClick={handleMergeSelected}
                >
                  Merge Selected
                </button>
              )}
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setSelectedIds(new Set())}
              >
                Clear
              </button>
            </>
          )}
        </div>
      </div>

      {peopleQuery.isLoading && (
        <div className="empty-state-card">Loading detected people...</div>
      )}

      {!peopleQuery.isLoading && people.length === 0 && (
        <div className="empty-state-card">
          <h2>No Faces Detected Yet</h2>
          <p>
            Import photos containing people. Detected faces will automatically
            cluster here after background AI processing completes.
          </p>
        </div>
      )}

      {people.length > 0 && (
        <>
          <div className="people-grid">
            {people.map((person) => {
              const isSelected = selectedIds.has(person.id);
              const displayName = person.name || "Unknown Person";
              return (
                <div
                  key={person.id}
                  className={`person-card ${
                    isSelected ? "person-card-selected" : ""
                  }`}
                >
                  <div
                    className="person-avatar-wrap"
                    onClick={() => toggleSelect(person.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") toggleSelect(person.id);
                    }}
                  >
                    {person.cover_face_url ? (
                      <img
                        src={resolveMediaUrl(person.cover_face_url)}
                        alt={displayName}
                        className="person-avatar"
                      />
                    ) : (
                      <div className="person-avatar-placeholder">?</div>
                    )}
                    {isSelected && <span className="person-check">✓</span>}
                  </div>

                  <div className="person-name" title={displayName}>
                    {displayName}
                  </div>
                  <div className="person-meta">{person.photo_count} photo(s)</div>

                  <div className="person-card-actions">
                    <button
                      type="button"
                      className="secondary-btn person-mini-btn"
                      onClick={() => onFilterPhotosByPeople([person])}
                    >
                      View Photos
                    </button>
                    <button
                      type="button"
                      className="secondary-btn person-mini-btn"
                      onClick={() => handleOpenRename(person)}
                    >
                      Rename
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {peopleQuery.hasNextPage && (
            <div className="people-load-more">
              <button
                type="button"
                className="secondary-btn"
                disabled={peopleQuery.isFetchingNextPage}
                onClick={() => peopleQuery.fetchNextPage()}
              >
                {peopleQuery.isFetchingNextPage
                  ? "Loading more people..."
                  : `Load More People (${people.length} loaded)`}
              </button>
            </div>
          )}
        </>
      )}

      {editingPerson && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Rename Person</h3>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setEditingPerson(null)}
              >
                ✕
              </button>
            </div>
            <form className="modal-create-form" onSubmit={handleRenameSubmit}>
              <input
                type="text"
                className="text-input"
                placeholder="Enter person name..."
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                autoFocus
              />
              <button
                type="submit"
                className="primary-btn"
                disabled={renamePerson.isPending}
              >
                Save
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
