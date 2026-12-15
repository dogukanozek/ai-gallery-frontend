import { useState } from "react";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { useHealth } from "./hooks/useHealth";
import { AlbumsPage } from "./pages/AlbumsPage";
import { GalleryPage } from "./pages/GalleryPage";
import { ImportPage } from "./pages/ImportPage";
import { PeoplePage } from "./pages/PeoplePage";

export function App() {
  const [activePage, setActivePage] = useState("gallery");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeAlbum, setActiveAlbum] = useState(null);
  const [selectedPersons, setSelectedPersons] = useState([]);
  const healthQuery = useHealth();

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
      case "import":
        return <ImportPage />;
      case "gallery":
      default:
        return (
          <GalleryPage
            searchQuery={searchQuery}
            activeAlbum={activeAlbum}
            selectedPersons={selectedPersons}
            onClearAlbum={() => setActiveAlbum(null)}
            onRemovePerson={(personId) =>
              setSelectedPersons((prev) => prev.filter((p) => p.id !== personId))
            }
            onClearPersons={() => setSelectedPersons([])}
            onGoPeople={() => setActivePage("people")}
            onGoImport={() => setActivePage("import")}
          />
        );
    }
  };

  return (
    <div className="app-shell">
      <TopBar
        healthQuery={healthQuery}
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          if (activePage !== "gallery") {
            setActivePage("gallery");
          }
        }}
        onNavigateImport={() => setActivePage("import")}
      />
      <div className="app-body">
        <Sidebar
          activePage={activePage}
          onSelectPage={handleSelectPage}
          healthData={healthQuery.data}
        />
        <main className="main-content">{renderPage()}</main>
      </div>
    </div>
  );
}

export default App;
