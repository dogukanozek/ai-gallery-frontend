import { useState } from "react";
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

  const healthQuery = useHealth();
  const aiStatusQuery = useAIStatus();
  const libraryStatusQuery = useLibraryScanStatus();
  const triggerLibraryScan = useTriggerLibraryScan();

  const handleSelectPage = (pageId) => {
    if (pageId === "gallery") {
      setActiveAlbum(null);
    }
    setActivePage(pageId);
  };

  const handleOpenAlbum = (album) => {
    setActiveAlbum(album);
    setActivePage("gallery");
  };

  const handleFilterPhotosByPeople = (persons) => {
    setSelectedPersons(persons);
    setActiveAlbum(null);
    setActivePage("gallery");
  };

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
            onToggleSearchMode={() =>
              setSearchMode((prev) =>
                prev === "keyword" ? "semantic" : "keyword"
              )
            }
            activeAlbum={activeAlbum}
            selectedPersons={selectedPersons}
            onClearAlbum={() => setActiveAlbum(null)}
            onRemovePerson={(personId) =>
              setSelectedPersons((prev) => prev.filter((p) => p.id !== personId))
            }
            onClearPersons={() => setSelectedPersons([])}
            onGoPeople={() => setActivePage("people")}
            onGoSimilar={() => setActivePage("similar")}
            onGoImport={() => setActivePage("import")}
            onSyncFolders={() => triggerLibraryScan.mutate()}
            isSyncing={
              triggerLibraryScan.isPending ||
              libraryStatusQuery.data?.status === "scanning"
            }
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
        isSyncing={
          triggerLibraryScan.isPending ||
          libraryStatusQuery.data?.status === "scanning"
        }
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
        onNavigateImport={() => setActivePage("import")}
      />
      <div className="app-body">
        <Sidebar
          activePage={activePage}
          onSelectPage={handleSelectPage}
          aiStats={aiStatusQuery.data}
          libraryStatus={libraryStatusQuery.data}
        />
        <main className="main-content">{renderPage()}</main>
      </div>
    </div>
  );
}

export default App;
