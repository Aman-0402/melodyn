import { Disc3, Home, ListMusic, Search } from "lucide-react";
import { go } from "../hooks/useRoute.js";

const TABS = [
  { id: "", label: "Home", Icon: Home },
  { id: "library", label: "Library", Icon: Disc3 },
  { id: "search", label: "Search", Icon: Search },
  { id: "playlists", label: "Playlists", Icon: ListMusic },
];

export function BottomNav({ route }) {
  const here = ["artist", "album"].includes(route[0]) ? "library" : route[0] === "playlist" ? "playlists" : route[0] ?? "";
  return (
    <nav className="tabs" aria-label="Main">
      {TABS.map(({ id, label, Icon }) => (
        <button key={id} type="button" className={here === id ? "on" : ""} aria-current={here === id ? "page" : undefined} onClick={() => go(id)}>
          <Icon size={22} aria-hidden />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
