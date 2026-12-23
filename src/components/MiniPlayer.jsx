import { Pause, Play, SkipForward } from "lucide-react";
import { usePlayer } from "../context/PlayerContext.jsx";
import { useUI } from "../context/UIContext.jsx";
import { CoverArt } from "./CoverArt.jsx";

/** The strip above the tabs: what is playing, play or pause, next. Tap it for the big player. */
export function MiniPlayer() {
  const { current, playing, toggle, next, position, duration } = usePlayer();
  const { openFull } = useUI();
  if (!current) return null;
  const pct = duration ? Math.min(100, (position / duration) * 100) : 0;
  return (
    <div className="mini">
      <button type="button" className="mini-open" onClick={openFull} aria-label={`Open player: ${current.title} by ${current.artist}`}>
        <span className={`mini-cover ${playing ? "spin" : ""}`}>
          <CoverArt song={current} />
        </span>
        <span className="row-text">
          <strong>{current.title}</strong>
          <small>{current.artist}</small>
        </span>
      </button>
      <button type="button" className="icon big" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
        {playing ? <Pause size={26} fill="currentColor" aria-hidden /> : <Play size={26} fill="currentColor" aria-hidden />}
      </button>
      <button type="button" className="icon" onClick={next} aria-label="Next song">
        <SkipForward size={22} fill="currentColor" aria-hidden />
      </button>
      <span className="mini-progress" style={{ transform: `scaleX(${pct / 100})` }} aria-hidden />
    </div>
  );
}
