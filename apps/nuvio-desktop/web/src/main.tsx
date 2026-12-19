import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { api } from "./api";
import { invoke } from "./tauri";
import { App } from "./App";
import { PipView } from "./player/PipView";
import { PlayerProvider } from "./player/PlayerContext";
import { SelftestView } from "./player/SelftestView";
import { runUiTest } from "./uitest/driver";
import { installDesktopFeel } from "./desktopFeel";
import { setSessionLang, useLang } from "./i18n";
// Arabic interface font, bundled with the app (no request to the internet); Latin stays Segoe UI.
import "@fontsource/ibm-plex-sans-arabic/arabic-400.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-500.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-600.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-700.css";
import "./styles.css";

// The automated player tests get only the video overlay: no catalogs are loaded, so their
// measurements are not mixed with addon traffic.
function Root() {
  // The interface re-mounts in another language; the player session (and the video) stays.
  const lang = useLang();
  const [mode, setMode] = useState<"app" | "selftest" | "uitest" | null>(null);
  useEffect(() => {
    api.appMode().then((m) => {
      if (m === "uitest") setSessionLang("pt");
      setMode(m);
    }, () => setMode("app"));
  }, []);
  useEffect(() => {
    if (mode === "uitest") void runUiTest();
    // Interface mounted: the (hidden) window is shown maximized now. A timer, not an animation
    // frame: frames may not run while the window is still hidden.
    if (mode !== null) window.setTimeout(() => void invoke("window_ready").catch(() => {}), 30);
  }, [mode]);
  if (mode === null) return null;
  if (mode === "selftest") return <SelftestView />;
  return (
    <PlayerProvider>
      <App key={lang} />
    </PlayerProvider>
  );
}

installDesktopFeel();
// The picture-in-picture window loads this same page and shows only its controls (`pip.rs`).
const pip = (window as { __NUVIO_PIP__?: boolean }).__NUVIO_PIP__ === true;

function LangRoot() {
  const lang = useLang();
  return pip ? <PipView key={lang} /> : <Root />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LangRoot />
  </StrictMode>,
);
