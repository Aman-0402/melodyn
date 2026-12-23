import { useEffect, useRef } from "react";
import { usePlayer } from "../context/PlayerContext.jsx";
import { attach, spectrum, wake } from "../lib/analyser.js";

const COUNT = 28;

/**
 * Bars that follow the real music (Web Audio) while it plays, and settle when it stops.
 * Without live data (turned off, or not available) they sway on their own while playing.
 */
export function Bars({ live = true, height = 56 }) {
  const { audioRef, playing } = usePlayer();
  const canvas = useRef(null);
  const levels = useRef(new Float32Array(COUNT));
  const still = useRef(matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    if (live && audioRef.current) attach(audioRef.current);
    wake();
  }, [live, audioRef, playing]);

  useEffect(() => {
    const el = canvas.current;
    const g = el.getContext("2d");
    let raf = 0;
    let t0 = performance.now();

    const draw = (now) => {
      raf = 0;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (el.width !== w * dpr) {
        el.width = w * dpr;
        el.height = h * dpr;
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const data = live && playing ? spectrum() : null;
      const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#ff7a59";
      const accent2 = getComputedStyle(document.documentElement).getPropertyValue("--accent-2").trim() || "#7c5cff";
      const fill = g.createLinearGradient(0, h, 0, 0);
      fill.addColorStop(0, accent2);
      fill.addColorStop(1, accent);
      g.fillStyle = fill;
      const gap = 4;
      const bw = (w - gap * (COUNT - 1)) / COUNT;
      let moving = false;
      for (let i = 0; i < COUNT; i++) {
        let goal = 0.06;
        if (playing && !still.current) {
          if (data) goal = Math.pow(data[Math.min(data.length - 1, Math.floor(2 + i * 1.3))] / 255, 1.3) * (0.7 + i * 0.012);
          else goal = 0.18 + 0.5 * Math.abs(Math.sin((now - t0) / 380 + i * 0.7) * Math.sin((now - t0) / 910 + i * 0.31));
        }
        const level = levels.current[i];
        levels.current[i] = level + (goal - level) * (goal > level ? 0.45 : 0.14);
        if (Math.abs(goal - levels.current[i]) > 0.004) moving = true;
        const bh = Math.max(3, levels.current[i] * h);
        const x = i * (bw + gap);
        g.beginPath();
        g.roundRect(x, h - bh, bw, bh, Math.min(bw / 2, 4));
        g.fill();
      }
      if ((playing || moving) && !document.hidden) raf = requestAnimationFrame(draw);
    };
    const kick = () => !raf && (raf = requestAnimationFrame(draw));
    kick();
    document.addEventListener("visibilitychange", kick);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", kick);
    };
  }, [live, playing]);

  return <canvas ref={canvas} className="bars" style={{ height }} role="presentation" />;
}

/** Three small bars that dance next to the song that is playing in a list. */
export function Equalizer({ playing }) {
  return (
    <span className={`eq ${playing ? "on" : ""}`} aria-hidden>
      <i />
      <i />
      <i />
    </span>
  );
}
