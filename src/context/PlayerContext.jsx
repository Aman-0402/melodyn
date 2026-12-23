import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useMediaSession } from "../hooks/useMediaSession.js";
import { useSleepTimer } from "../hooks/useSleepTimer.js";
import { buildOrder, nextIndex, nextRepeat, prevIndex, sortSongs } from "../lib/library.js";
import { readPrefs, writePrefs } from "../lib/prefs.js";
import { getAudio } from "../lib/store.js";
import { useLibrary } from "./LibraryContext.jsx";

const Player = createContext(null);
export const usePlayer = () => useContext(Player);

export function PlayerProvider({ children }) {
  const { songs, byId, ready, pushRecent, say } = useLibrary();
  const audioRef = useRef(null);
  const url = useRef(null);
  const token = useRef(0);
  const saved = useRef(readPrefs());
  const lastSave = useRef(0);
  const failures = useRef(0);

  const [queue, setQueue] = useState({ base: [], order: [], index: -1 });
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(() => saved.current.volume ?? 1);
  const [shuffle, setShuffle] = useState(() => Boolean(saved.current.shuffle));
  const [repeat, setRepeat] = useState(() => (["off", "all", "one"].includes(saved.current.repeat) ? saved.current.repeat : "off"));

  const currentId = queue.order[queue.index] ?? null;
  const current = currentId ? byId(currentId) : null;

  // Everything the audio events need, always the latest, without re-attaching the listeners.
  const latest = useRef({});
  latest.current = { queue, repeat, shuffle, volume, current };

  const sleepTimer = useSleepTimer({ audioRef, volume, pause: () => audioRef.current?.pause() });
  latest.current.stopAtEnd = sleepTimer.stopAtEnd;

  const remember = useCallback((id, pos) => writePrefs({ last: id ? { id, position: Math.floor(pos) } : null }), []);

  /** Loads a song into the audio element and optionally starts it. */
  const load = useCallback(
    async (id, { autoplay = true, startAt = 0 } = {}) => {
      const audio = audioRef.current;
      const mine = ++token.current;
      const blob = await getAudio(id).catch(() => null);
      if (mine !== token.current) return false;
      const stream = byId(id)?.stream;
      if (!blob && !stream) {
        say("That song is not on this phone yet. Add its file from the Library.");
        setPlaying(false);
        return false;
      }
      if (url.current) URL.revokeObjectURL(url.current);
      url.current = blob ? URL.createObjectURL(blob) : null;
      // A copy on the phone plays offline; otherwise the song streams from the site, in pieces as it plays.
      audio.src = blob ? url.current : new URL(stream, document.baseURI).href;
      audio.volume = latest.current.volume;
      setPosition(startAt);
      setDuration(0);
      if (startAt) audio.addEventListener("loadedmetadata", () => (audio.currentTime = startAt), { once: true });
      if (autoplay) {
        try {
          await audio.play();
          pushRecent(id);
        } catch {
          setPlaying(false);
        }
      }
      return true;
    },
    [pushRecent, say, byId],
  );

  const go = useCallback(
    (order, base, index, autoplay = true) => {
      if (index < 0 || !order[index]) return;
      setQueue({ base, order, index });
      load(order[index], { autoplay });
    },
    [load],
  );

  /** Starts `startId` from a list and makes the list the queue. Songs not on the phone are left out. */
  const playList = useCallback(
    (ids, startId, { shuffle: wanted } = {}) => {
      const base = ids.filter((id) => byId(id)?.available);
      if (!base.length) return say("None of these songs are on this phone yet.");
      const mix = wanted ?? latest.current.shuffle;
      if (wanted !== undefined && wanted !== latest.current.shuffle) {
        setShuffle(wanted);
        writePrefs({ shuffle: wanted });
      }
      const first = base.includes(startId) ? startId : mix ? base[Math.floor(Math.random() * base.length)] : base[0];
      const order = buildOrder(base, first, mix);
      go(order, base, order.indexOf(first));
    },
    [byId, go, say],
  );

  const next = useCallback(
    (auto = false) => {
      const { queue: q, repeat: r } = latest.current;
      const i = nextIndex(q.index, q.order.length, r, auto);
      if (i < 0) {
        // The queue is over: stay on the last song, at the start, paused.
        const audio = audioRef.current;
        audio.currentTime = 0;
        setPlaying(false);
        return;
      }
      if (i === q.index) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
        return;
      }
      go(q.order, q.base, i);
    },
    [go],
  );

  const prev = useCallback(() => {
    const { queue: q, repeat: r } = latest.current;
    const i = prevIndex(q.index, q.order.length, audioRef.current.currentTime, r);
    if (i === q.index) {
      audioRef.current.currentTime = 0;
      setPosition(0);
    } else if (i >= 0) go(q.order, q.base, i);
  }, [go]);

  const play = useCallback(() => {
    const audio = audioRef.current;
    if (!latest.current.current) {
      const all = sortSongs(songs.filter((s) => s.available), "title").map((s) => s.id);
      if (all.length) playList(all, all[0]);
      else say("Add some songs first.");
      return;
    }
    if (!audio.src) load(latest.current.current.id, { autoplay: true, startAt: audio.currentTime || 0 });
    else audio.play().catch(() => {});
  }, [load, playList, say, songs]);
  const pause = useCallback(() => audioRef.current?.pause(), []);
  const toggle = useCallback(() => (audioRef.current?.paused === false ? pause() : play()), [pause, play]);

  const seek = useCallback((t) => {
    const audio = audioRef.current;
    const limit = Number.isFinite(audio.duration) ? audio.duration : t;
    audio.currentTime = Math.max(0, Math.min(t, limit));
    setPosition(audio.currentTime);
  }, []);

  const setVolume = useCallback((v) => {
    const value = Math.max(0, Math.min(1, v));
    setVolumeState(value);
    if (audioRef.current) audioRef.current.volume = value;
    writePrefs({ volume: value });
  }, []);

  /** Jump to a place in the queue. */
  const jump = useCallback(
    (i) => {
      const q = latest.current.queue;
      if (q.order[i]) go(q.order, q.base, i);
    },
    [go],
  );
  /** Take a song out of the queue (not the one playing). */
  const dequeue = useCallback((i) => {
    setQueue((q) => {
      if (i === q.index || !q.order[i]) return q;
      const id = q.order[i];
      return { base: q.base.filter((x) => x !== id), order: q.order.filter((_, k) => k !== i), index: i < q.index ? q.index - 1 : q.index };
    });
  }, []);
  const lastVolume = useRef(1);
  const toggleMute = useCallback(() => {
    const v = latest.current.volume;
    if (v > 0) {
      lastVolume.current = v;
      setVolume(0);
    } else setVolume(lastVolume.current || 1);
  }, [setVolume]);

  const toggleShuffle = useCallback(() => {
    const on = !latest.current.shuffle;
    setShuffle(on);
    writePrefs({ shuffle: on });
    setQueue((q) => {
      const id = q.order[q.index];
      if (!id) return q;
      const order = buildOrder(q.base, id, on);
      return { ...q, order, index: order.indexOf(id) };
    });
  }, []);
  const cycleRepeat = useCallback(() => {
    const r = nextRepeat(latest.current.repeat);
    setRepeat(r);
    writePrefs({ repeat: r });
  }, []);

  // The audio element's own events.
  useEffect(() => {
    const audio = audioRef.current;
    const on = {
      play: () => setPlaying(true),
      playing: () => (failures.current = 0),
      pause: () => {
        setPlaying(false);
        remember(latest.current.current?.id, audio.currentTime);
      },
      loadedmetadata: () => setDuration(audio.duration),
      durationchange: () => Number.isFinite(audio.duration) && setDuration(audio.duration),
      timeupdate: () => {
        setPosition(audio.currentTime);
        const now = Date.now();
        if (now - lastSave.current > 3000) {
          lastSave.current = now;
          remember(latest.current.current?.id, audio.currentTime);
        }
      },
      ended: () => (latest.current.stopAtEnd() ? (audio.currentTime = 0) : next(true)),
      error: () => {
        if (!audio.src) return;
        failures.current++;
        setPlaying(false);
        // Skip a broken file, but stop once every song in the queue has failed in a row.
        if (failures.current >= Math.max(1, latest.current.queue.order.length)) return say(latest.current.queue.order.length > 1 ? "This browser could not play these songs." : "This song could not be played. Check your connection and try again.");
        say("That file could not be played. Skipping to the next song.");
        setTimeout(() => next(true), 900);
      },
    };
    for (const [name, fn] of Object.entries(on)) audio.addEventListener(name, fn);
    const hide = () => document.hidden && remember(latest.current.current?.id, audio.currentTime);
    document.addEventListener("visibilitychange", hide);
    addEventListener("pagehide", hide);
    return () => {
      for (const [name, fn] of Object.entries(on)) audio.removeEventListener(name, fn);
      document.removeEventListener("visibilitychange", hide);
      removeEventListener("pagehide", hide);
    };
  }, [next, remember, say]);

  // On the next launch: the song that was playing, at the same place, paused.
  const restored = useRef(false);
  useEffect(() => {
    if (!ready || restored.current) return;
    restored.current = true;
    const last = saved.current.last;
    const song = last && byId(last.id);
    if (!song?.available) return;
    const base = sortSongs(songs.filter((s) => s.available), "title").map((s) => s.id);
    const order = buildOrder(base, song.id, latest.current.shuffle);
    setQueue({ base, order, index: order.indexOf(song.id) });
    load(song.id, { autoplay: false, startAt: last.position || 0 });
  }, [ready, byId, songs, load]);

  // A song removed from the phone while it is the current one.
  useEffect(() => {
    if (currentId && ready && !byId(currentId)?.available) {
      const audio = audioRef.current;
      audio?.pause();
      audio?.removeAttribute("src");
      audio?.load();
      setQueue({ base: [], order: [], index: -1 });
    }
  }, [currentId, ready, byId, songs]);

  const actions = useMemo(() => ({ play, pause, next: () => next(false), prev, seek, now: () => audioRef.current?.currentTime ?? 0 }), [play, pause, next, prev, seek]);
  useMediaSession({ current, playing, position, duration: duration || current?.duration || 0, actions });

  const value = {
    audioRef, current, playing, position, duration: duration || current?.duration || 0, volume, shuffle, repeat, queue, playList, toggle, play, pause,
    next: () => next(false), prev, seek, setVolume, toggleMute, jump, dequeue, toggleShuffle, cycleRepeat, sleep: sleepTimer,
  };
  return (
    <Player.Provider value={value}>
      {children}
      <audio ref={audioRef} preload="metadata" crossOrigin="anonymous" />
    </Player.Provider>
  );
}
