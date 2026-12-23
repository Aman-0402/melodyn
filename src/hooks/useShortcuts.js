import { useEffect } from "react";
import { usePlayer } from "../context/PlayerContext.jsx";
import { go } from "./useRoute.js";

/** Keys for a computer: space plays, arrows seek and change volume, shift with arrows skips, / searches. */
let tabbing = false; // true after Tab, false after a click or touch: tells a keyboard user from a mouse user
addEventListener("pointerdown", () => (tabbing = false), true);
addEventListener("keydown", (e) => e.key === "Tab" && (tabbing = true), true);

export function useShortcuts() {
  const p = usePlayer();
  useEffect(() => {
    const key = (e) => {
      const t = e.target;
      if (e.ctrlKey || e.metaKey || e.altKey || t.closest?.("input, textarea, select, [contenteditable], dialog, [role=dialog]")) return;
      // A button reached with the keyboard keeps its own Space and Enter; one that was only clicked does not.
      if (t.tagName === "BUTTON" && (e.key === " " || e.key === "Enter") && tabbing) return;
      const now = () => p.audioRef.current?.currentTime ?? 0;
      switch (e.key) {
        case " ":
          e.preventDefault();
          return p.toggle();
        case "ArrowRight":
          return e.shiftKey ? p.next() : p.seek(now() + 5);
        case "ArrowLeft":
          return e.shiftKey ? p.prev() : p.seek(now() - 5);
        case "ArrowUp":
          e.preventDefault();
          return p.setVolume(p.volume + 0.05);
        case "ArrowDown":
          e.preventDefault();
          return p.setVolume(p.volume - 0.05);
        case "m":
          return p.toggleMute();
        case "s":
          return p.toggleShuffle();
        case "r":
          return p.cycleRepeat();
        case "/":
          e.preventDefault();
          return go("search");
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });
}
