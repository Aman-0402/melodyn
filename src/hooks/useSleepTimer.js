import { useCallback, useEffect, useRef, useState } from "react";

const FADE = 8; // seconds of fading before the music stops

/**
 * Stops the music after a chosen time, or at the end of the song, with a slow fade.
 * `setSleep(minutes)`, `setSleep("song")` or `setSleep(null)` to cancel.
 */
export function useSleepTimer({ audioRef, volume, pause }) {
  const [sleep, setSleepState] = useState(null); // { until } or { song: true }
  const [left, setLeft] = useState(0);
  const latest = useRef({ volume, pause });
  latest.current = { volume, pause };
  const sleepRef = useRef(null);
  sleepRef.current = sleep;

  const setSleep = useCallback(
    (what) => {
      if (audioRef.current) audioRef.current.volume = latest.current.volume;
      if (what === null) setSleepState(null);
      else if (what === "song") setSleepState({ song: true });
      else setSleepState({ until: Date.now() + what * 60000, minutes: what });
      setLeft(what && what !== "song" ? what * 60 : 0);
    },
    [audioRef],
  );

  useEffect(() => {
    if (!sleep?.until) return;
    const tick = () => {
      const remaining = (sleep.until - Date.now()) / 1000;
      setLeft(Math.max(0, Math.ceil(remaining)));
      const audio = audioRef.current;
      if (remaining <= 0) {
        latest.current.pause();
        if (audio) audio.volume = latest.current.volume;
        setSleepState(null);
      } else if (remaining <= FADE && audio) audio.volume = latest.current.volume * (remaining / FADE);
    };
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [sleep, audioRef]);

  /** Called when a song ends by itself: true when the timer says to stop here instead of moving on. */
  const stopAtEnd = useCallback(() => {
    if (!sleepRef.current?.song) return false;
    setSleepState(null);
    return true;
  }, []);

  return { sleep, left, setSleep, stopAtEnd };
}
