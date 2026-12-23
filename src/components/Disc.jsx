import { useEffect, useRef } from "react";
import { CoverArt } from "./CoverArt.jsx";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A turntable in 3D: a slab, a record with grooves and the cover as its label, and a tonearm.
 * The whole thing leans toward the pointer (or tilts with the phone) and light slides across the grooves.
 * The arm sets down when the song plays and creeps toward the middle as it goes.
 */
export function Disc({ song, playing, progress = 0, className = "" }) {
  const deck = useRef(null);

  useEffect(() => {
    const el = deck.current;
    if (!el || still()) return;
    let pointer = false;
    const set = (x, y) => {
      el.style.setProperty("--px", x.toFixed(3));
      el.style.setProperty("--py", y.toFixed(3));
    };
    const move = (e) => {
      pointer = true;
      const r = el.getBoundingClientRect();
      set(Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)), Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)));
    };
    const leave = () => {
      pointer = false;
      set(0, 0);
    };
    // Phones: tilt with the phone, a little. (Where a permission is needed, only touch and pointer work.)
    const orient = (e) => {
      if (pointer || e.gamma == null) return;
      set(Math.max(-1, Math.min(1, e.gamma / 28)), Math.max(-1, Math.min(1, ((e.beta ?? 45) - 45) / 28)));
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointerup", (e) => e.pointerType === "touch" && leave());
    const canOrient = typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission !== "function";
    if (canOrient) addEventListener("deviceorientation", orient);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      if (canOrient) removeEventListener("deviceorientation", orient);
    };
  }, []);

  // Rest, then outer groove (-8deg) to inner groove (-25deg) over the length of the song.
  const arm = playing ? -8 - 17 * Math.min(1, Math.max(0, progress)) : 3;

  return (
    <div className={`turntable ${className}`} ref={deck} style={{ "--arm": `${arm}deg` }} aria-hidden>
      <div className="deck">
        <div className="slab" />
        <div className={`record ${playing ? "spin" : ""}`}>
          <div className="vinyl">
            <div className="label">
              <CoverArt song={song} name="Melodyn" />
            </div>
            <i className="hole" />
          </div>
        </div>
        <div className="sheen" />
        <div className="arm">
          <i className="pivot" />
          <i className="bar" />
          <i className="head" />
        </div>
      </div>
    </div>
  );
}
