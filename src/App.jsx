import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LibraryProgressBar } from "./components/LibraryProgressBar";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { useHealth } from "./hooks/useHealth";
import {
  useAIStatus,
  useLibraryScanStatus,
  useTriggerLibraryScan,
} from "./hooks/usePhotos";
import { AlbumsPage } from "./pages/AlbumsPage";
import { GalleryPage } from "./pages/GalleryPage";
import { ImportPage } from "./pages/ImportPage";
import { PeoplePage } from "./pages/PeoplePage";
import { SimilarFramesPage } from "./pages/SimilarFramesPage";

export function App() {
  const [activePage, setActivePage] = useState("gallery");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchMode, setSearchMode] = useState("keyword");
  const [activeAlbum, setActiveAlbum] = useState(null);
  const [selectedPersons, setSelectedPersons] = useState([]);
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [textFilter, setTextFilter] = useState(null); // null | true | false
  const [hasFacesOnly, setHasFacesOnly] = useState(false);

  const queryClient = useQueryClient();
  const healthQuery = useHealth();
  const libraryStatusQuery = useLibraryScanStatus();
  const triggerLibraryScan = useTriggerLibraryScan();
  const scanStatus = libraryStatusQuery.data?.status;
  const isSyncing =
    triggerLibraryScan.isPending ||
    scanStatus === "scanning" ||
    scanStatus === "queued";
  const aiStatusQuery = useAIStatus({ forcePoll: isSyncing });

  const aiStats = aiStatusQuery.data;
  const activeBackgroundCount =
    (aiStats?.pending || 0) +
    (aiStats?.processing || 0) +
    (aiStats?.media_pending || 0);
  const prevActiveCountRef = useRef(0);
  const prevScanStatusRef = useRef(scanStatus);

  useEffect(() => {
    const aiFinished = prevActiveCountRef.current > 0 && activeBackgroundCount === 0;
    const scanFinished =
      (prevScanStatusRef.current === "scanning" || prevScanStatusRef.current === "queued") &&
      scanStatus !== "scanning" &&
      scanStatus !== "queued";
    if (aiFinished || scanFinished) {
      queryClient.invalidateQueries({ queryKey: ["photos"] });
      queryClient.invalidateQueries({ queryKey: ["people"] });
      queryClient.invalidateQueries({ queryKey: ["gallery", "filter-options"] });
    }
    prevActiveCountRef.current = activeBackgroundCount;
    prevScanStatusRef.current = scanStatus;
  }, [activeBackgroundCount, scanStatus, queryClient]);

  const handleSelectPage = (pageId) => {
    if (pageId === "gallery") {
      setActiveAlbum(null);
      setSelectedPersons([]);
      setFavoriteOnly(false);
      setTextFilter(null);
      setHasFacesOnly(false);
      setActivePage("gallery");
      return;
    }
    if (pageId === "favorites") {
      setActiveAlbum(null);
      setSelectedPersons([]);
      setFavoriteOnly(true);
      setTextFilter(null);
      setHasFacesOnly(false);
      setActivePage("gallery");
      return;
    }
    if (pageId === "documents") {
      setActiveAlbum(null);
      setSelectedPersons([]);
      setFavoriteOnly(false);
      setTextFilter(true);
      setHasFacesOnly(false);
      setActivePage("gallery");
      return;
    }
    setActivePage(pageId);
  };

  const handleOpenAlbum = (album) => {
    setActiveAlbum(album);
    setFavoriteOnly(false);
    setTextFilter(null);
    setHasFacesOnly(false);
    setActivePage("gallery");
  };

  const handleFilterPhotosByPeople = (persons) => {
    setSelectedPersons(persons);
    setActiveAlbum(null);
    setFavoriteOnly(false);
    setTextFilter(null);
    setHasFacesOnly(false);
    setActivePage("gallery");
  };

  const activeNavId =
    activePage === "gallery" && !activeAlbum && selectedPersons.length === 0
      ? favoriteOnly && textFilter === null && !hasFacesOnly
        ? "favorites"
        : textFilter === true && !favoriteOnly && !hasFacesOnly
        ? "documents"
        : "gallery"
      : activePage === "gallery" && activeAlbum
      ? "albums"
      : activePage;

  const renderPage = () => {
    switch (activePage) {
      case "albums":
        return <AlbumsPage onOpenAlbum={handleOpenAlbum} />;
      case "people":
        return (
          <PeoplePage onFilterPhotosByPeople={handleFilterPhotosByPeople} />
        );
      case "similar":
        return <SimilarFramesPage />;
      case "import":
        return (
          <ImportPage
            healthQuery={healthQuery}
            aiStatusQuery={aiStatusQuery}
            libraryStatusQuery={libraryStatusQuery}
            triggerLibraryScan={triggerLibraryScan}
          />
        );
      case "gallery":
      default:
        return (
          <GalleryPage
            searchQuery={searchQuery}
            searchMode={searchMode}
            activeAlbum={activeAlbum}
            selectedPersons={selectedPersons}
            favoriteOnly={favoriteOnly}
            textFilter={textFilter}
            hasFacesOnly={hasFacesOnly}
            onToggleFavoriteOnly={() => setFavoriteOnly((prev) => !prev)}
            onTextFilterChange={setTextFilter}
            onToggleHasFacesOnly={() => setHasFacesOnly((prev) => !prev)}
            onResetQuickFilters={() => {
              setFavoriteOnly(false);
              setTextFilter(null);
              setHasFacesOnly(false);
            }}
            onClearAlbum={() => setActiveAlbum(null)}
            onRemovePerson={(personId) =>
              setSelectedPersons((prev) => prev.filter((p) => p.id !== personId))
            }
            onClearPersons={() => setSelectedPersons([])}
            onClearSearch={() => setSearchQuery("")}
            onGoImport={() => setActivePage("import")}
            onSyncFolders={() => triggerLibraryScan.mutate()}
            isSyncing={isSyncing}
          />
        );
    }
  };

  return (
    <div className="app-shell">
      <TopBar
        healthQuery={healthQuery}
        aiStats={aiStatusQuery.data}
        libraryStatus={libraryStatusQuery.data}
        isSyncing={isSyncing}
        onSyncFolders={() => triggerLibraryScan.mutate()}
        searchQuery={searchQuery}
        searchMode={searchMode}
        onSearchModeChange={setSearchMode}
        onSearchChange={(val) => {
          setSearchQuery(val);
          if (activePage !== "gallery") {
            setActivePage("gallery");
          }
        }}
        onGoHome={() => handleSelectPage("gallery")}
        onGoImport={() => setActivePage("import")}
      />
      <div className="app-body">
        <Sidebar
          activeNavId={activeNavId}
          onSelectPage={handleSelectPage}
          aiStats={aiStatusQuery.data}
          libraryStatus={libraryStatusQuery.data}
        />
        <main className="main-content">
          <LibraryProgressBar
            libraryStatus={libraryStatusQuery.data}
            aiStats={aiStatusQuery.data}
            isSyncing={isSyncing}
          />
          {renderPage()}
        </main>
      </div>
    </div>
  );
}

export default App;
