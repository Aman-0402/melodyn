import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import songsFile from "../data/songs.json";
import { forgetCover } from "../lib/art.js";
import { importFiles } from "../lib/import.js";
import { mergeSongs } from "../lib/library.js";
import { readPrefs, writePrefs } from "../lib/prefs.js";
import { addSamples } from "../lib/sample.js";
import { listSongs, removeSongs, usage } from "../lib/store.js";

const Library = createContext(null);
export const useLibrary = () => useContext(Library);

const uid = () => Math.random().toString(36).slice(2, 9);

export function LibraryProvider({ children }) {
  const first = useRef(readPrefs());
  const [imported, setImported] = useState([]);
  const [ready, setReady] = useState(false);
  const [favorites, setFavorites] = useState(() => first.current.favorites ?? []);
  const [playlists, setPlaylists] = useState(() => first.current.playlists ?? []);
  const [recents, setRecents] = useState(() => first.current.recents ?? []);
  // Bars send the sound through Web Audio, which some phones pause when the screen locks. So they start off on touch screens
  // and on elsewhere, until the person picks. An old saved "on" that was never picked by hand counts as unpicked.
  const [barsPick, setBarsPick] = useState(() => (first.current.barsPicked ? first.current.liveBars : null));
  const liveBars = barsPick ?? !window.matchMedia?.("(pointer: coarse)").matches;
  const setLiveBars = useCallback((on) => setBarsPick(!!on), []);
  const [progress, setProgress] = useState(null);
  const [notice, setNotice] = useState(null);

  const songs = useMemo(() => mergeSongs(songsFile, imported), [imported]);
  const index = useMemo(() => new Map(songs.map((s) => [s.id, s])), [songs]);
  // Songs that left the app (the old 30 second previews) are dropped from favorites, playlists and recents.
  useEffect(() => {
    if (!ready) return;
    const known = (id) => index.has(id);
    setFavorites((f) => (f.every(known) ? f : f.filter(known)));
    setRecents((r) => (r.every(known) ? r : r.filter(known)));
    setPlaylists((p) => (p.every((x) => x.songIds.every(known)) ? p : p.map((x) => ({ ...x, songIds: x.songIds.filter(known) }))));
  }, [ready, index]);
  const byId = useCallback((id) => index.get(id) ?? null, [index]);

  const say = useCallback((text) => setNotice({ text, at: Date.now() }), []);

  const refresh = useCallback(async () => {
    try {
      setImported(await listSongs());
    } catch {
      say("This browser would not open storage for songs, so songs cannot be kept on this phone.");
    }
    setReady(true);
  }, [say]);
  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => writePrefs({ favorites, playlists, recents, liveBars: barsPick ?? false, barsPicked: barsPick !== null }), [favorites, playlists, recents, barsPick]);

  const toggleFavorite = useCallback((id) => setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [id, ...f])), []);
  const isFavorite = useCallback((id) => favorites.includes(id), [favorites]);

  const pushRecent = useCallback((id) => setRecents((r) => [id, ...r.filter((x) => x !== id)].slice(0, 20)), []);

  const createPlaylist = useCallback((name, firstSong) => {
    const id = uid();
    setPlaylists((p) => [...p, { id, name: name.trim().slice(0, 40) || "New playlist", songIds: firstSong ? [firstSong] : [] }]);
    return id;
  }, []);
  const renamePlaylist = useCallback((id, name) => setPlaylists((p) => p.map((x) => (x.id === id ? { ...x, name: name.trim().slice(0, 40) || x.name } : x))), []);
  const deletePlaylist = useCallback((id) => setPlaylists((p) => p.filter((x) => x.id !== id)), []);
  const addToPlaylist = useCallback((id, songId) => setPlaylists((p) => p.map((x) => (x.id === id && !x.songIds.includes(songId) ? { ...x, songIds: [...x.songIds, songId] } : x))), []);
  const removeFromPlaylist = useCallback((id, songId) => setPlaylists((p) => p.map((x) => (x.id === id ? { ...x, songIds: x.songIds.filter((s) => s !== songId) } : x))), []);

  const addSongs = useCallback(
    async (files) => {
      setProgress({ done: 0, total: files.length, name: "" });
      const result = await importFiles(files, (done, total, name) => setProgress({ done, total, name }));
      await refresh();
      setProgress(null);
      const bits = result.kept.length || !result.lyrics ? [`${result.kept.length} ${result.kept.length === 1 ? "song" : "songs"} added`] : [];
      if (result.lyrics) bits.push(`${result.lyrics} ${result.lyrics === 1 ? "lyrics file" : "lyrics files"} matched`);
      if (result.orphanLyrics) bits.push(`${result.orphanLyrics} lyrics without a song of the same name`);
      if (result.skipped) bits.push(`${result.skipped} not audio`);
      if (result.failed) bits.push(`${result.failed} could not be read`);
      say(bits.join(", "));
      return result;
    },
    [refresh, say],
  );

  const addSampleSongs = useCallback(async () => {
    setProgress({ done: 0, total: 4, name: "" });
    try {
      await addSamples((done, total, name) => setProgress({ done, total, name }));
      await refresh();
      say("4 sample songs added");
    } catch {
      say("The sample songs could not be made in this browser.");
    }
    setProgress(null);
  }, [refresh, say]);

  const removeSong = useCallback(
    async (ids) => {
      const list = Array.isArray(ids) ? ids : [ids];
      for (const id of list) {
        const s = index.get(id);
        if (s) forgetCover(s);
      }
      await removeSongs(list);
      setFavorites((f) => f.filter((x) => !list.includes(x)));
      setRecents((r) => r.filter((x) => !list.includes(x)));
      setPlaylists((p) => p.map((x) => ({ ...x, songIds: x.songIds.filter((s) => !list.includes(s)) })));
      await refresh();
      say(list.length === 1 ? "Song removed from this phone" : `${list.length} songs removed from this phone`);
    },
    [index, refresh, say],
  );

  const value = {
    songs, byId, ready, favorites, isFavorite, toggleFavorite, playlists, createPlaylist, renamePlaylist, deletePlaylist, addToPlaylist, removeFromPlaylist,
    recents, pushRecent, addSongs, addSampleSongs, removeSong, progress, notice, say, liveBars, setLiveBars, usage, imported,
  };
  return <Library.Provider value={value}>{children}</Library.Provider>;
}
