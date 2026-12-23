import { useState } from "react";
import { useLibrary } from "../context/LibraryContext.jsx";
import { usePlayer } from "../context/PlayerContext.jsx";
import { SongList } from "./SongRow.jsx";

const SHOWN = 10;

function Group({ title, songs }) {
  const { playList } = usePlayer();
  const [all, setAll] = useState(false);
  const shown = all ? songs : songs.slice(0, SHOWN);
  return (
    <section aria-labelledby={`h-${title}`}>
      <h2 id={`h-${title}`}>{title}</h2>
      <p className="hint">Each song plays a 30 second preview. Open a song's menu to hear the full one in Apple Music.</p>
      <SongList songs={shown} onPlay={(s) => playList(shown.map((r) => r.id), s.id)} />
      {songs.length > SHOWN && !all && (
        <button type="button" className="btn wide" onClick={() => setAll(true)}>
          Show {songs.length - SHOWN} more
        </button>
      )}
    </section>
  );
}

/** Songs from the charts, a batch at a time (npm run trending). They play Apple's 30 second previews. */
export function Trending() {
  const { trending } = useLibrary();
  const groups = new Map();
  for (const s of trending) groups.set(s.chartLabel, [...(groups.get(s.chartLabel) ?? []), s]);
  return [...groups].map(([title, songs]) => <Group key={title} title={title} songs={songs} />);
}
