import { useEffect, useRef } from "react";
import { CoverArt } from "./CoverArt.jsx";

/**
 * A row of covers that tilts away from the middle, like flipping through records in a crate.
 * Scroll or swipe to flip; tap the middle one to play it, a side one to bring it forward.
 */
export function CoverFlow({ songs, onPlay }) {
  const scroller = useRef(null);

  useEffect(() => {
    const el = scroller.current;
    let raf = 0;
    const update = () => {
      raf = 0;
      const mid = el.scrollLeft + el.clientWidth / 2;
      for (const card of el.children) {
        const o = (card.offsetLeft + card.offsetWidth / 2 - mid) / card.offsetWidth;
        const c = Math.max(-3, Math.min(3, o));
        card.style.setProperty("--o", c.toFixed(3));
        card.style.setProperty("--a", Math.abs(c).toFixed(3));
      }
    };
    const on = () => !raf && (raf = requestAnimationFrame(update));
    update();
    el.addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    return () => {
      el.removeEventListener("scroll", on);
      removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
  }, [songs.length]);

  const press = (e, song) => {
    const card = e.currentTarget;
    if (Math.abs(Number(card.style.getPropertyValue("--o"))) < 0.35) onPlay(song);
    else card.scrollIntoView({ inline: "center", block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <div className="flow" ref={scroller} role="list" aria-label="Jump back in">
      {songs.map((s) => (
        <button key={s.id} type="button" role="listitem" className="flow-card" onClick={(e) => press(e, s)} aria-label={`${s.title} by ${s.artist}`}>
          <span className="flow-art">
            <CoverArt song={s} />
          </span>
          <span className="flow-text">
            <strong>{s.title}</strong>
            <small>{s.artist}</small>
          </span>
        </button>
      ))}
    </div>
  );
}
