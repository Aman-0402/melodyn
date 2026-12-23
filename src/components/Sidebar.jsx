import { Disc3, Heart, Home, ListMusic, Search } from "lucide-react";
import { useLibrary } from "../context/LibraryContext.jsx";
import { go } from "../hooks/useRoute.js";
import { AddSongs } from "./AddSongs.jsx";
import { Logo } from "./Logo.jsx";

const TABS = [
  { id: "", label: "Home", Icon: Home },
  { id: "library", label: "Library", Icon: Disc3 },
  { id: "search", label: "Search", Icon: Search },
  { id: "playlists", label: "Playlists", Icon: ListMusic },
];

/** Big screens: the pages down the left, with your playlists under them. */
export function Sidebar({ route }) {
  const { playlists, favorites } = useLibrary();
  const here = ["artist", "album"].includes(route[0]) ? "library" : route[0] === "playlist" ? "playlists" : route[0] ?? "";
  return (
    <aside className="side">
      <button type="button" className="logo" onClick={() => go()} aria-label="Melodyn, home">
        <Logo size={38} />
        Melodyn
      </button>
      <nav aria-label="Main">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} type="button" className={here === id && route[0] !== "playlist" ? "on" : ""} aria-current={here === id && route[0] !== "playlist" ? "page" : undefined} onClick={() => go(id)}>
            <Icon size={20} aria-hidden />
            {label}
          </button>
        ))}
      </nav>
      <div className="side-lists">
        <h2>Playlists</h2>
        <button type="button" className={route[0] === "playlist" && route[1] === "favorites" ? "on" : ""} onClick={() => go("playlist", "favorites")}>
          <Heart size={18} aria-hidden /> Favorites <small>{favorites.length}</small>
        </button>
        {playlists.map((p) => (
          <button key={p.id} type="button" className={route[0] === "playlist" && route[1] === p.id ? "on" : ""} onClick={() => go("playlist", p.id)}>
            <ListMusic size={18} aria-hidden /> <span>{p.name}</span> <small>{p.songIds.length}</small>
          </button>
        ))}
      </div>
      <AddSongs compact />
    </aside>
  );
}
