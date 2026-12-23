import { useState } from "react";
import { SearchBar } from "../components/SearchBar.jsx";
import { SongList } from "../components/SongRow.jsx";
import { ArtistRow } from "../components/ArtistRow.jsx";
import { useLibrary } from "../context/LibraryContext.jsx";
import { usePlayer } from "../context/PlayerContext.jsx";
import { groupSongs, searchSongs } from "../lib/library.js";

export function Search() {
  const { songs, trending } = useLibrary();
  const { playList } = usePlayer();
  const [q, setQ] = useState("");
  const found = q.trim() ? searchSongs(songs, q) : [];
  const artists = q.trim() ? groupSongs(found, "artist") : [];
  const previews = q.trim() ? searchSongs(trending, q) : [];
  return (
    <div className="page">
      <h1>Search</h1>
      <SearchBar value={q} onChange={setQ} />
      {!q.trim() && <p className="hint">Type part of a song, artist or album name. It works offline.</p>}
      {q.trim() && !found.length && !previews.length && <p className="hint">Nothing matches “{q.trim()}”. Check the spelling or try fewer words.</p>}
      {artists.length > 0 && (
        <section aria-labelledby="s-artists">
          <h2 id="s-artists">Artists</h2>
          <ArtistRow artists={artists} />
        </section>
      )}
      {found.length > 0 && (
        <section aria-labelledby="s-songs">
          <h2 id="s-songs">Songs <small>{found.length}</small></h2>
          <SongList songs={found} onPlay={(s) => playList(found.map((x) => x.id), s.id)} />
        </section>
      )}
      {previews.length > 0 && (
        <section aria-labelledby="s-previews">
          <h2 id="s-previews">Trending previews <small>{previews.length}</small></h2>
          <p className="hint">These play a 30 second preview.</p>
          <SongList songs={previews.slice(0, 40)} onPlay={(s) => playList(previews.slice(0, 40).map((x) => x.id), s.id)} />
        </section>
      )}
    </div>
  );
}
