import { useRef } from "react";
import { Camera, ChevronLeft, Play, Shuffle } from "lucide-react";
import { ArtistPhoto } from "../components/CoverArt.jsx";
import { SongList } from "../components/SongRow.jsx";
import { useLibrary } from "../context/LibraryContext.jsx";
import { usePlayer } from "../context/PlayerContext.jsx";
import { back } from "../hooks/useRoute.js";
import { setPhoto, shrinkPhoto } from "../lib/photos.js";
import { groupSongs, slug, sortSongs } from "../lib/library.js";

export function Missing({ what }) {
  return (
    <div className="page">
      <button type="button" className="back" onClick={back}>
        <ChevronLeft size={22} aria-hidden /> Back
      </button>
      <section className="empty">
        <h2>{what} not found</h2>
        <p>It may have been removed from this phone.</p>
      </section>
    </div>
  );
}

export function Artist({ id }) {
  const { songs, ready, say } = useLibrary();
  const { playList } = usePlayer();
  const pick = useRef(null);
  if (!ready) return <div className="page" />;
  const artist = groupSongs(songs, "artist").find((a) => a.slug === id);
  if (!artist) return <Missing what="Artist" />;
  const list = sortSongs(artist.songs, "album");
  const ids = list.map((s) => s.id);
  const albums = groupSongs(list, "album");
  return (
    <div className="page">
      <button type="button" className="back" onClick={back}>
        <ChevronLeft size={22} aria-hidden /> Back
      </button>
      <header className="artist-head">
        <button type="button" className="photo-btn" onClick={() => pick.current.click()} aria-label={`Change the photo of ${artist.name}`}>
          <ArtistPhoto artist={artist} className="round" />
          <span><Camera size={18} aria-hidden /></span>
        </button>
        <input
          ref={pick}
          type="file"
          accept="image/*"
          hidden
          onChange={async (e) => {
            const f = e.target.files[0];
            e.target.value = "";
            if (!f) return;
            try {
              await setPhoto(artist.slug, await shrinkPhoto(f));
              say(`Photo changed for ${artist.name}`);
            } catch {
              say("That picture could not be read.");
            }
          }}
        />
        <div>
          <h1>{artist.name}</h1>
          <p>{artist.count} {artist.count === 1 ? "song" : "songs"}{albums.length > 1 ? `, ${albums.length} albums` : ""}</p>
        </div>
      </header>
      <div className="quick">
        <button type="button" className="btn primary" onClick={() => playList(ids, ids[0], { shuffle: false })}>
          <Play size={20} fill="currentColor" aria-hidden /> Play
        </button>
        <button type="button" className="btn" onClick={() => playList(ids, null, { shuffle: true })}>
          <Shuffle size={20} aria-hidden /> Shuffle
        </button>
      </div>
      {albums.length > 1 ? (
        albums.map((a) => (
          <section key={a.slug} aria-label={a.name}>
            <h2>{a.name}</h2>
            <SongList songs={a.songs} showArtist={false} onPlay={(s) => playList(ids, s.id)} />
          </section>
        ))
      ) : (
        <SongList songs={list} showArtist={false} onPlay={(s) => playList(ids, s.id)} />
      )}
    </div>
  );
}

export function Album({ id }) {
  const { songs, ready } = useLibrary();
  const { playList } = usePlayer();
  if (!ready) return <div className="page" />;
  const album = groupSongs(songs, "album").find((a) => a.slug === id);
  if (!album) return <Missing what="Album" />;
  const ids = album.songs.map((s) => s.id);
  return (
    <div className="page">
      <button type="button" className="back" onClick={back}>
        <ChevronLeft size={22} aria-hidden /> Back
      </button>
      <header className="artist-head">
        <h1>{album.name}</h1>
        <p>{album.songs[0].artist} · {album.count} {album.count === 1 ? "song" : "songs"}</p>
      </header>
      <div className="quick">
        <button type="button" className="btn primary" onClick={() => playList(ids, ids[0], { shuffle: false })}>
          <Play size={20} fill="currentColor" aria-hidden /> Play
        </button>
        <button type="button" className="btn" onClick={() => playList(ids, null, { shuffle: true })}>
          <Shuffle size={20} aria-hidden /> Shuffle
        </button>
      </div>
      <SongList songs={album.songs} onPlay={(s) => playList(ids, s.id)} />
    </div>
  );
}

export { slug };
