import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { UpdateBar } from "./components/UpdateBar.jsx";
import { Opening } from "./components/Opening.jsx";
import { BottomNav } from "./components/BottomNav.jsx";
import { FullPlayer, NowPanel } from "./components/FullPlayer.jsx";
import { MiniPlayer } from "./components/MiniPlayer.jsx";
import { Sidebar } from "./components/Sidebar.jsx";
import { PlaylistPicker, Progress, SongMenu, TimerSheet, Toast } from "./components/Panels.jsx";
import { usePlayer } from "./context/PlayerContext.jsx";
import { useMedia } from "./hooks/useMedia.js";
import { useRoute } from "./hooks/useRoute.js";
import { useShortcuts } from "./hooks/useShortcuts.js";
import { loadCover } from "./lib/art.js";
import { themeOfCover } from "./lib/cover.js";
import { Album, Artist, Missing } from "./screens/Artist.jsx";
import { Home } from "./screens/Home.jsx";
import { Library } from "./screens/Library.jsx";
import { Playlist, Playlists } from "./screens/Playlists.jsx";
import { Search } from "./screens/Search.jsx";

/** The colours follow the song: its cover sets the accent, and a slow mist of that colour drifts behind everything. */
function useSongColours() {
  const { current } = usePlayer();
  useEffect(() => {
    let on = true;
    (async () => {
      const root = document.documentElement.style;
      if (!current) {
        root.removeProperty("--accent");
        root.removeProperty("--accent-2");
        return;
      }
      const theme = await themeOfCover(await loadCover(current), `${current.artist} ${current.album}`);
      if (!on) return;
      root.setProperty("--accent", theme.accent);
      root.setProperty("--accent-2", theme.accent2);
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#0b0a12");
    })();
    return () => {
      on = false;
    };
  }, [current?.id, current?.cover]);
}

function Screen({ route }) {
  const [name, id] = route;
  switch (name) {
    case undefined:
      return <Home />;
    case "library":
      return <Library />;
    case "search":
      return <Search />;
    case "playlists":
      return <Playlists />;
    case "playlist":
      return <Playlist id={id} />;
    case "artist":
      return <Artist id={id} />;
    case "album":
      return <Album id={id} />;
    default:
      return <Missing what="Page" />;
  }
}

export function App() {
  const route = useRoute();
  const { current, playing } = usePlayer();
  useSongColours();
  useShortcuts();
  const wide = useMedia("(min-width: 1000px)");

  // A new screen starts at the top.
  useEffect(() => {
    document.getElementById("main")?.scrollTo({ top: 0 });
  }, [route.join("/")]);

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (
    <div className={`app ${wide ? "wide" : ""} ${playing ? "is-playing" : ""} ${current ? "has-mini" : ""}`}>
      <div className="mist" aria-hidden>
        <i />
        <i />
      </div>
      {wide && <Sidebar route={route} />}
      <main id="main" tabIndex={-1}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={route.join("/") || "home"} initial={reduce ? false : { opacity: 0, y: 18, rotateX: -4 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} style={{ transformPerspective: 1200 }} exit={reduce ? undefined : { opacity: 0 }} transition={{ duration: 0.18 }}>
            <Screen route={route} />
          </motion.div>
        </AnimatePresence>
      </main>
      {wide ? (
        <NowPanel />
      ) : (
        <>
          <MiniPlayer />
          <BottomNav route={route} />
          <FullPlayer />
        </>
      )}
      <SongMenu />
      <PlaylistPicker />
      <TimerSheet />
      <Progress />
      <Toast />
      <UpdateBar />
      <Opening />
    </div>
  );
}
