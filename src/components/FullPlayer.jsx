import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Heart, ListMusic, ListPlus, Mic2, Moon, Music2, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward } from "lucide-react";
import { useLibrary } from "../context/LibraryContext.jsx";
import { usePlayer } from "../context/PlayerContext.jsx";
import { useUI } from "../context/UIContext.jsx";
import { go } from "../hooks/useRoute.js";
import { formatTime, slug } from "../lib/library.js";
import { Bars } from "./Bars.jsx";
import { Disc } from "./Disc.jsx";
import { Lyrics } from "./Lyrics.jsx";
import { Queue } from "./Queue.jsx";
import { Volume } from "./Volume.jsx";

function Seek({ position, duration, onSeek }) {
  const [drag, setDrag] = useState(null);
  const shown = drag ?? position;
  return (
    <div className="seek">
      <input
        type="range"
        min="0"
        max={Math.max(1, Math.floor(duration))}
        step="1"
        value={Math.min(Math.floor(shown), Math.floor(duration) || 0)}
        onChange={(e) => setDrag(Number(e.target.value))}
        onPointerUp={() => drag !== null && (onSeek(drag), setDrag(null))}
        onKeyUp={() => drag !== null && (onSeek(drag), setDrag(null))}
        onBlur={() => drag !== null && (onSeek(drag), setDrag(null))}
        style={{ "--fill": `${duration ? (shown / duration) * 100 : 0}%` }}
        aria-label="Seek"
        aria-valuetext={`${formatTime(shown)} of ${formatTime(duration)}`}
        disabled={!duration}
      />
      <div className="times">
        <span>{formatTime(shown)}</span>
        <span>{formatTime(duration)}</span>
      </div>
    </div>
  );
}

const TABS = [
  { id: "disc", label: "Record", Icon: Music2 },
  { id: "lyrics", label: "Lyrics", Icon: Mic2 },
  { id: "queue", label: "Up next", Icon: ListMusic },
];

/** Everything about the song playing: the record, its words, the queue, the buttons. Used in the sheet on phones and the side panel on big screens. */
export function NowPlaying({ onArtist }) {
  const { openPicker, setTimerOpen } = useUI();
  const { current, playing, toggle, next, prev, position, duration, seek, shuffle, toggleShuffle, repeat, cycleRepeat, sleep } = usePlayer();
  const { isFavorite, toggleFavorite, liveBars } = useLibrary();
  const [tab, setTab] = useState("disc");

  const fav = current ? isFavorite(current.id) : false;
  const RepeatIcon = repeat === "one" ? Repeat1 : Repeat;
  const sleepText = sleep.sleep?.song ? "End of song" : sleep.sleep?.until ? `${Math.ceil(sleep.left / 60)} min` : null;

  if (!current)
    return (
      <div className="np idle">
        <Disc song={null} playing={false} />
        <h2>Nothing playing</h2>
        <p className="hint">Pick a song and it plays here.</p>
      </div>
    );

  return (
    <div className="np">
      <div className="seg small" role="tablist" aria-label="Now playing view">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>
            <Icon size={16} aria-hidden /> {label}
          </button>
        ))}
      </div>

      <div className={`np-body tab-${tab}`}>
        {tab === "disc" && (
          <div className="stage">
            <Disc song={current} playing={playing} progress={duration ? position / duration : 0} />
          </div>
        )}
        {tab === "lyrics" && <Lyrics song={current} />}
        {tab === "queue" && <Queue />}
      </div>

      <div className="meta">
        <div className="meta-text">
          <h2>{current.title}</h2>
          {current.preview ? (
            <span className="link-plain">
              {current.artist} · 30 second preview
            </span>
          ) : (
            <button type="button" className="link" onClick={() => onArtist(slug(current.artist))}>
              {current.artist}
            </button>
          )}
        </div>
        <button type="button" className="icon" onClick={() => openPicker(current)} aria-label="Add to a playlist">
          <ListPlus size={24} aria-hidden />
        </button>
        <button type="button" className={`icon heart ${fav ? "on" : ""}`} onClick={() => toggleFavorite(current.id)} aria-pressed={fav} aria-label={fav ? "Remove from favorites" : "Add to favorites"}>
          <Heart size={26} fill={fav ? "currentColor" : "none"} aria-hidden />
        </button>
      </div>

      <Bars live={liveBars} />
      <Seek position={position} duration={duration} onSeek={seek} />

      <div className="controls">
        <button type="button" className={`icon ${shuffle ? "lit" : ""}`} onClick={toggleShuffle} aria-pressed={shuffle} aria-label="Shuffle">
          <Shuffle size={22} aria-hidden />
        </button>
        <button type="button" className="icon" onClick={prev} aria-label="Previous song">
          <SkipBack size={30} fill="currentColor" aria-hidden />
        </button>
        <button type="button" className="play" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
          {playing ? <Pause size={34} fill="currentColor" aria-hidden /> : <Play size={34} fill="currentColor" aria-hidden />}
        </button>
        <button type="button" className="icon" onClick={next} aria-label="Next song">
          <SkipForward size={30} fill="currentColor" aria-hidden />
        </button>
        <button type="button" className={`icon ${repeat !== "off" ? "lit" : ""}`} onClick={cycleRepeat} aria-label={`Repeat: ${repeat}`}>
          <RepeatIcon size={22} aria-hidden />
        </button>
      </div>

      <footer className="full-foot">
        <button type="button" className={`chip ${sleepText ? "lit" : ""}`} onClick={() => setTimerOpen(true)}>
          <Moon size={16} aria-hidden /> {sleepText ?? "Sleep timer"}
        </button>
        <span className="desk-only"><Volume /></span>
      </footer>
    </div>
  );
}

/** Phones and tablets: the player slides up over the screen. */
export function FullPlayer() {
  const { full, closeFull } = useUI();
  const { current } = usePlayer();
  const ref = useRef(null);

  useEffect(() => {
    if (!full) return;
    const before = document.activeElement;
    ref.current?.querySelector(".close")?.focus({ preventScroll: true });
    const key = (e) => e.key === "Escape" && closeFull();
    addEventListener("keydown", key);
    document.documentElement.classList.add("sheet-open");
    return () => {
      removeEventListener("keydown", key);
      document.documentElement.classList.remove("sheet-open");
      before?.focus?.({ preventScroll: true });
    };
  }, [full, closeFull]);

  return (
    <AnimatePresence>
      {full && current && (
        <motion.section ref={ref} className="full" role="dialog" aria-modal="true" aria-label="Now playing" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 34, stiffness: 320 }}>
          <header className="full-top">
            <button type="button" className="icon close" onClick={closeFull} aria-label="Close player">
              <ChevronDown size={28} aria-hidden />
            </button>
            <span>Now playing</span>
            <span className="icon" aria-hidden />
          </header>
          <NowPlaying onArtist={(s) => { closeFull(); setTimeout(() => go("artist", s), 60); }} />
        </motion.section>
      )}
    </AnimatePresence>
  );
}

/** Big screens: the player stays on the right, always. */
export function NowPanel() {
  return (
    <aside className="now-panel" aria-label="Now playing">
      <NowPlaying onArtist={(s) => go("artist", s)} />
    </aside>
  );
}
