import { useState } from "react";
import { ChevronLeft, Heart, ListMusic, Pencil, Play, Plus, Shuffle, Trash2, X } from "lucide-react";
import { SongRow } from "../components/SongRow.jsx";
import { useLibrary } from "../context/LibraryContext.jsx";
import { usePlayer } from "../context/PlayerContext.jsx";
import { back, go } from "../hooks/useRoute.js";
import { Missing } from "./Artist.jsx";

export function Playlists() {
  const { playlists, createPlaylist, favorites } = useLibrary();
  const [name, setName] = useState("");
  return (
    <div className="page">
      <h1>Playlists</h1>
      <form
        className="new-list"
        onSubmit={(e) => {
          e.preventDefault();
          const id = createPlaylist(name || "New playlist");
          setName("");
          go("playlist", id);
        }}
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name a new playlist" maxLength={40} aria-label="New playlist name" />
        <button type="submit" className="btn primary">
          <Plus size={18} aria-hidden /> Create
        </button>
      </form>
      <ul className="lists">
        <li>
          <button type="button" onClick={() => go("playlist", "favorites")}>
            <span className="list-art fav"><Heart size={24} fill="currentColor" aria-hidden /></span>
            <span className="row-text">
              <strong>Favorites</strong>
              <small>{favorites.length} {favorites.length === 1 ? "song" : "songs"}</small>
            </span>
          </button>
        </li>
        {playlists.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => go("playlist", p.id)}>
              <span className="list-art"><ListMusic size={24} aria-hidden /></span>
              <span className="row-text">
                <strong>{p.name}</strong>
                <small>{p.songIds.length} {p.songIds.length === 1 ? "song" : "songs"}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {!playlists.length && <p className="hint">Playlists you make show up here. Add a song to one from its ⋮ menu.</p>}
    </div>
  );
}

export function Playlist({ id }) {
  const { playlists, favorites, byId, ready, renamePlaylist, deletePlaylist, removeFromPlaylist, toggleFavorite } = useLibrary();
  const { playList } = usePlayer();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  if (!ready) return <div className="page" />;
  const isFav = id === "favorites";
  const list = isFav ? { id, name: "Favorites", songIds: favorites } : playlists.find((p) => p.id === id);
  if (!list) return <Missing what="Playlist" />;
  const songs = list.songIds.map(byId).filter(Boolean);
  const ids = songs.map((s) => s.id);
  const remove = (s) => (isFav ? toggleFavorite(s.id) : removeFromPlaylist(list.id, s.id));
  return (
    <div className="page">
      <button type="button" className="back" onClick={back}>
        <ChevronLeft size={22} aria-hidden /> Back
      </button>
      <header className="artist-head">
        {editing ? (
          <form className="new-list" onSubmit={(e) => { e.preventDefault(); renamePlaylist(list.id, draft); setEditing(false); }}>
            <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={40} aria-label="Playlist name" autoFocus />
            <button type="submit" className="btn primary">Save</button>
          </form>
        ) : (
          <div>
            <h1>{list.name}</h1>
            <p>{songs.length} {songs.length === 1 ? "song" : "songs"}</p>
          </div>
        )}
      </header>
      <div className="quick">
        <button type="button" className="btn primary" disabled={!songs.some((s) => s.available)} onClick={() => playList(ids, ids.find((i) => byId(i).available), { shuffle: false })}>
          <Play size={20} fill="currentColor" aria-hidden /> Play
        </button>
        <button type="button" className="btn" disabled={!songs.some((s) => s.available)} onClick={() => playList(ids, null, { shuffle: true })}>
          <Shuffle size={20} aria-hidden /> Shuffle
        </button>
        {!isFav && (
          <>
            <button type="button" className="btn icon-btn" onClick={() => { setDraft(list.name); setEditing(true); }} aria-label="Rename playlist">
              <Pencil size={20} aria-hidden />
            </button>
            <button type="button" className="btn icon-btn danger" onClick={() => { if (confirm(`Delete “${list.name}”? The songs stay in your library.`)) { deletePlaylist(list.id); go("playlists"); } }} aria-label="Delete playlist">
              <Trash2 size={20} aria-hidden />
            </button>
          </>
        )}
      </div>
      {songs.length === 0 ? (
        <p className="hint">{isFav ? "Tap the heart on a song and it lands here." : "Empty for now. Use a song's ⋮ menu and choose Add to a playlist."}</p>
      ) : (
        <ul className="list">
          {songs.map((s) => (
            <SongRow
              key={s.id}
              song={s}
              onPlay={() => playList(ids, s.id)}
              trailing={
                !isFav && (
                  <button type="button" className="icon" onClick={() => remove(s)} aria-label={`Remove ${s.title} from this playlist`}>
                    <X size={18} aria-hidden />
                  </button>
                )
              }
            />
          ))}
        </ul>
      )}
    </div>
  );
}
