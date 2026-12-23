import { useEffect } from "react";
import { artworkFor } from "../lib/art.js";

/** Title, artist and cover on the lock screen and in the notification shade, and working buttons there. */
export function useMediaSession({ current, playing, position, duration, actions }) {
  useEffect(() => {
    if (!("mediaSession" in navigator) || !current) return;
    let gone = false;
    const set = (artwork) =>
      !gone &&
      (navigator.mediaSession.metadata = new MediaMetadata({
        title: current.title,
        artist: current.artist,
        album: current.album,
        artwork: artwork ? [{ src: artwork, sizes: "512x512" }] : [],
      }));
    set(null);
    artworkFor(current).then(set).catch(() => {});
    return () => {
      gone = true;
    };
  }, [current]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.playbackState = playing ? "playing" : "paused";
  }, [playing]);

  useEffect(() => {
    if (!("mediaSession" in navigator) || !current || !Number.isFinite(duration) || duration <= 0) return;
    try {
      navigator.mediaSession.setPositionState({ duration, position: Math.min(position, duration), playbackRate: 1 });
    } catch {
      // Some browsers refuse odd values while a song is loading.
    }
  }, [current, position, duration]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const handlers = {
      play: () => actions.play(),
      pause: () => actions.pause(),
      previoustrack: () => actions.prev(),
      nexttrack: () => actions.next(),
      seekto: (d) => actions.seek(d.seekTime),
      seekbackward: (d) => actions.seek(actions.now() - (d.seekOffset ?? 10)),
      seekforward: (d) => actions.seek(actions.now() + (d.seekOffset ?? 10)),
    };
    for (const [name, fn] of Object.entries(handlers)) {
      try {
        navigator.mediaSession.setActionHandler(name, fn);
      } catch {
        // An action this browser does not know.
      }
    }
    return () => {
      for (const name of Object.keys(handlers)) {
        try {
          navigator.mediaSession.setActionHandler(name, null);
        } catch {
          // Same.
        }
      }
    };
  }, [actions]);
}
