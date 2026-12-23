import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ExternalLink, Heart, ListPlus, Plus, Trash2, UserRound } from "lucide-react";
import { useLibrary } from "../context/LibraryContext.jsx";
import { usePlayer } from "../context/PlayerContext.jsx";
import { useUI } from "../context/UIContext.jsx";
import { go } from "../hooks/useRoute.js";
import { slug } from "../lib/library.js";
import { Sheet } from "./Sheet.jsx";

/** The menu behind a song's three dots. */
export function SongMenu() {
  const { menuSong: song, closeMenu, openPicker } = useUI();
  const { isFavorite, toggleFavorite, removeSong } = useLibrary();
  const shown = song;
  return (
    <Sheet open={Boolean(song)} title={shown?.title ?? "Song"} onClose={closeMenu}>
      {shown && (
        <ul className="menu">
          <li>
            <button type="button" onClick={() => (toggleFavorite(shown.id), closeMenu())}>
              <Heart size={20} aria-hidden /> {isFavorite(shown.id) ? "Remove from favorites" : "Add to favorites"}
            </button>
          </li>
          <li>
            <button type="button" onClick={() => (closeMenu(), openPicker(shown))}>
              <ListPlus size={20} aria-hidden /> Add to a playlist
            </button>
          </li>
          <li>
            <button type="button" onClick={() => (closeMenu(), go("artist", slug(shown.artist)))}>
              <UserRound size={20} aria-hidden /> Go to {shown.artist}
            </button>
          </li>
          {shown.store && (
            <li>
              <a href={shown.store} target="_blank" rel="noreferrer" onClick={closeMenu}>
                <ExternalLink size={20} aria-hidden /> Hear the full song in Apple Music
              </a>
            </li>
          )}
          {shown.onPhone && (
            <li>
              <button type="button" className="danger" onClick={() => (closeMenu(), removeSong(shown.id))}>
                <Trash2 size={20} aria-hidden /> Remove from this phone
              </button>
            </li>
          )}
        </ul>
      )}
    </Sheet>
  );
}

/** Pick a playlist for a song, or make a new one. */
export function PlaylistPicker() {
  const { pickSong: song, closePicker } = useUI();
  const { playlists, createPlaylist, addToPlaylist, say } = useLibrary();
  const [name, setName] = useState("");
  useEffect(() => setName(""), [song]);
  const add = (id, label) => {
    addToPlaylist(id, song.id);
    say(`Added to ${label}`);
    closePicker();
  };
  return (
    <Sheet open={Boolean(song)} title="Add to playlist" onClose={closePicker}>
      {song && (
        <>
          <form
            className="new-list"
            onSubmit={(e) => {
              e.preventDefault();
              const id = createPlaylist(name || "New playlist", song.id);
              say(`Added to ${name.trim() || "New playlist"}`);
              closePicker();
              void id;
            }}
          >
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New playlist name" maxLength={40} aria-label="New playlist name" />
            <button type="submit" className="btn primary">
              <Plus size={18} aria-hidden /> Create
            </button>
          </form>
          <ul className="menu">
            {playlists.map((p) => {
              const has = p.songIds.includes(song.id);
              return (
                <li key={p.id}>
                  <button type="button" disabled={has} onClick={() => add(p.id, p.name)}>
                    {has ? <Check size={20} aria-hidden /> : <ListPlus size={20} aria-hidden />} {p.name} <small>{p.songIds.length}</small>
                  </button>
                </li>
              );
            })}
            {!playlists.length && <li className="hint">No playlists yet. Name one above.</li>}
          </ul>
        </>
      )}
    </Sheet>
  );
}

const CHOICES = [
  { label: "10 minutes", value: 10 },
  { label: "20 minutes", value: 20 },
  { label: "30 minutes", value: 30 },
  { label: "1 hour", value: 60 },
  { label: "End of this song", value: "song" },
];

export function TimerSheet() {
  const { timerOpen, setTimerOpen } = useUI();
  const { sleep } = usePlayer();
  const close = () => setTimerOpen(false);
  return (
    <Sheet open={timerOpen} title="Sleep timer" onClose={close}>
      <p className="hint pad">The music fades out and stops, so you can fall asleep to it.</p>
      <ul className="menu">
        {CHOICES.map((c) => (
          <li key={c.label}>
            <button type="button" onClick={() => (sleep.setSleep(c.value), close())}>
              {c.label}
            </button>
          </li>
        ))}
        {sleep.sleep && (
          <li>
            <button type="button" className="danger" onClick={() => (sleep.setSleep(null), close())}>
              Turn timer off
            </button>
          </li>
        )}
      </ul>
    </Sheet>
  );
}

/** A short message at the bottom: songs added, errors. */
export function Toast() {
  const { notice } = useLibrary();
  const [shown, setShown] = useState(null);
  useEffect(() => {
    if (!notice) return;
    setShown(notice);
    const t = setTimeout(() => setShown(null), 4200);
    return () => clearTimeout(t);
  }, [notice]);
  return (
    <div className="toast-wrap" role="status" aria-live="polite">
      <AnimatePresence>
        {shown && (
          <motion.div key={shown.at} className="toast" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
            {shown.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Shown while songs are being added. */
export function Progress() {
  const { progress } = useLibrary();
  return (
    <AnimatePresence>
      {progress && (
        <motion.div className="progress" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="status">
          <div className="progress-card">
            <strong>Adding songs</strong>
            <small>
              {progress.done} of {progress.total}
              {progress.name ? ` · ${progress.name}` : ""}
            </small>
            <span className="bar">
              <i style={{ width: `${(progress.done / Math.max(1, progress.total)) * 100}%` }} />
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
