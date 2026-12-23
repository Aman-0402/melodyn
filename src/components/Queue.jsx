import { X } from "lucide-react";
import { useLibrary } from "../context/LibraryContext.jsx";
import { usePlayer } from "../context/PlayerContext.jsx";
import { CoverArt } from "./CoverArt.jsx";
import { Equalizer } from "./Bars.jsx";

/** What plays next. Tap to jump there; the x takes a song out of the queue. */
export function Queue() {
  const { queue, jump, dequeue, playing, shuffle, repeat } = usePlayer();
  const { byId } = useLibrary();
  if (!queue.order.length) return <div className="lyrics none"><p>The queue is empty.</p><small>Play a song and the rest of its list lines up here.</small></div>;
  return (
    <div className="queue">
      <p className="hint">{shuffle ? "Shuffled" : "In order"}{repeat === "all" ? ", repeating the list" : repeat === "one" ? ", repeating this song" : ""}</p>
      <ul className="list">
        {queue.order.map((id, i) => {
          const s = byId(id);
          if (!s) return null;
          const now = i === queue.index;
          return (
            <li key={`${id}-${i}`} className={`row ${now ? "active" : ""} ${i < queue.index ? "done" : ""}`}>
              <button type="button" className="row-main" onClick={() => jump(i)} aria-label={`${now ? "Playing" : "Play"} ${s.title}`}>
                <span className="thumb">
                  <CoverArt song={s} />
                  {now && <Equalizer playing={playing} />}
                </span>
                <span className="row-text">
                  <strong>{s.title}</strong>
                  <small>{s.artist}</small>
                </span>
              </button>
              {!now && (
                <button type="button" className="icon" onClick={() => dequeue(i)} aria-label={`Remove ${s.title} from the queue`}>
                  <X size={18} aria-hidden />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
