import "@fontsource/figtree/400.css";
import "@fontsource/figtree/600.css";
import "@fontsource/outfit/600.css";
import "@fontsource/outfit/700.css";
import "@fontsource/outfit/800.css";
import { createRoot } from "react-dom/client";
import { App } from "./App.jsx";
import { LibraryProvider } from "./context/LibraryContext.jsx";
import { PlayerProvider } from "./context/PlayerContext.jsx";
import { UIProvider } from "./context/UIContext.jsx";
import "./styles/theme.css";
import "./styles/app.css";

createRoot(document.getElementById("root")).render(
  <LibraryProvider>
    <PlayerProvider>
      <UIProvider>
        <App />
      </UIProvider>
    </PlayerProvider>
  </LibraryProvider>,
);

// The service worker keeps the app itself working with no network. Songs are on the phone already.
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  // After an update the new files take over: reload once, but never while a song is playing.
  const hadOne = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (window.__melodynUpdating || (hadOne && document.querySelector("audio")?.paused !== false)) location.reload();
  });
  addEventListener("load", () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}));
}
