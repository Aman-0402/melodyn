import { Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { playOpening } from "../lib/chime.js";
import { readPrefs } from "../lib/prefs.js";

const SHOW_MS = 2900;
const FADE_MS = 500;
const BARS = 36;
const LETTERS = [..."Melodyn"];
const FLAG = "melodyn:opened";

/** Each time the app is launched, once. Not with reduced motion, and not if it was turned off in the Library. */
function wanted() {
  try {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    if (readPrefs().opening === false) return false;
    return !sessionStorage.getItem(FLAG);
  } catch {
    return false;
  }
}

/** Plays the opening sound on a fresh AudioContext. Phones often block sound until the first touch; then `wait` says so. */
function startSound(done, wait) {
  if (readPrefs().openSound === false || document.querySelector("audio")?.paused === false) return () => {};
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return () => {};
  const ctx = new Ctx();
  let closed = false;
  let played = false;
  const finish = (seconds) => setTimeout(() => !closed && ctx.close().catch(() => {}), seconds * 1000 + 300);
  const play = () => {
    if (played || closed) return;
    played = true;
    off();
    done(false);
    finish(playOpening(ctx));
  };
  const onTouch = () => ctx.resume().then(play).catch(() => {});
  const off = () => {
    removeEventListener("pointerdown", onTouch, true);
    removeEventListener("keydown", onTouch, true);
  };
  if (ctx.state === "running") play();
  else {
    ctx.resume().then(() => ctx.state === "running" && play()).catch(() => {});
    setTimeout(() => {
      if (!played && !closed) {
        wait(true);
        addEventListener("pointerdown", onTouch, true);
        addEventListener("keydown", onTouch, true);
      }
    }, 120);
  }
  return () => {
    closed = true;
    off();
    ctx.close().catch(() => {});
  };
}

export function Opening() {
  const [phase, setPhase] = useState(() => (wanted() ? "in" : "off")); // in, out, off
  const [round, setRound] = useState(0); // a new number restarts the animation
  const [needTap, setNeedTap] = useState(false);

  // "Play the opening again" in the Library asks for it with an event.
  useEffect(() => {
    const again = () => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      setNeedTap(false);
      setRound((r) => r + 1);
      setPhase("in");
    };
    addEventListener("melodyn:opening", again);
    return () => removeEventListener("melodyn:opening", again);
  }, []);

  useEffect(() => {
    if (phase !== "in") return;
    try {
      sessionStorage.setItem(FLAG, "1");
    } catch {
      // Not remembered: it will play again on reload, which is harmless.
    }
    const stopSound = startSound(() => setNeedTap(false), setNeedTap);
    const out = setTimeout(() => setPhase("out"), SHOW_MS);
    const onKey = (e) => e.key === "Escape" && setPhase("out");
    addEventListener("keydown", onKey);
    return () => {
      clearTimeout(out);
      removeEventListener("keydown", onKey);
      stopSound();
    };
  }, [phase === "in", round]);

  useEffect(() => {
    if (phase !== "out") return;
    const gone = setTimeout(() => setPhase("off"), FADE_MS);
    return () => clearTimeout(gone);
  }, [phase]);

  if (phase === "off") return null;
  return (
    <div key={round} className={`open ${phase === "out" ? "out" : ""}`} role="dialog" aria-modal="true" aria-label="Melodyn is opening">
      <div className="open-glow" aria-hidden />
      <svg className="open-art" viewBox="-80 -80 672 672" aria-hidden focusable="false">
        <defs>
          <linearGradient id="open-m" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ff8a54" />
            <stop offset=".55" stopColor="#ff5f7e" />
            <stop offset="1" stopColor="#8f6bf0" />
          </linearGradient>
        </defs>
        {Array.from({ length: BARS }, (_, i) => (
          <g key={i} className="open-spoke" transform={`rotate(${(i * 360) / BARS} 256 256)`}>
            <rect className={`open-bar ${i % 2 ? "b" : "a"}`} x="252" y="18" width="8" height="40" rx="4" style={{ "--i": i, "--h": (0.55 + 0.95 * Math.abs(Math.sin(i * 1.7))).toFixed(2) }} />
          </g>
        ))}
        <circle className="open-ring" cx="256" cy="256" r="190" />
        <circle className="open-ring two" cx="256" cy="256" r="190" />
        <g className="open-record">
          <g className="open-turn">
            <circle cx="256" cy="256" r="190" fill="#0f0d19" stroke="#fff" strokeOpacity=".16" strokeWidth="6" />
            <circle cx="256" cy="256" r="160" fill="none" stroke="#fff" strokeOpacity=".08" strokeWidth="4" />
            <circle cx="256" cy="256" r="132" fill="none" stroke="#fff" strokeOpacity=".07" strokeWidth="4" />
            <path d="M96 256a160 160 0 0 1 160-160M416 256a160 160 0 0 1-160 160" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="7" strokeLinecap="round" />
          </g>
        </g>
        <path className="open-m" pathLength="1" d="M168 334V182l88 106 88-106v152" fill="none" stroke="url(#open-m)" strokeWidth="56" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <p className="open-word" aria-hidden>
        {LETTERS.map((c, k) => (
          <span key={k} style={{ "--k": k }}>{c}</span>
        ))}
      </p>
      <div className="open-foot">
        {needTap && (
          <span className="open-hint" role="status">
            <Volume2 size={18} aria-hidden /> Tap anywhere for sound
          </span>
        )}
        <button type="button" className="open-skip" onClick={() => setPhase("out")} autoFocus>
          Skip
        </button>
      </div>
    </div>
  );
}
