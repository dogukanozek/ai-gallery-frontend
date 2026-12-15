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
  const healthQuery = useHealth();

  const renderPage = () => {
    switch (activePage) {
      case "albums":
        return <AlbumsPage />;
      case "people":
        return <PeoplePage />;
      case "import":
        return <ImportPage />;
      case "gallery":
      default:
        return (
          <GalleryPage
            healthQuery={healthQuery}
            onGoImport={() => setActivePage("import")}
          />
        );
    }
  };

  return (
    <div className="app-shell">
      <TopBar
        healthQuery={healthQuery}
        onNavigateImport={() => setActivePage("import")}
      />
      <div className="app-body">
        <Sidebar
          activePage={activePage}
          onSelectPage={setActivePage}
          healthData={healthQuery.data}
        />
        <main className="main-content">{renderPage()}</main>
      </div>
    </div>
  );
}

export default App;
