import { useEffect, useMemo, useRef, useState } from "react";
import { FileText, Pencil } from "lucide-react";
import { usePlayer } from "../context/PlayerContext.jsx";
import { activeLine, parseLyrics } from "../lib/lyrics.js";
import { getLyrics, saveLyrics } from "../lib/store.js";

/** The words of the song playing: follows the music when they have times, scrolls like text when they do not. */
export function Lyrics({ song }) {
  const { position, seek } = usePlayer();
  const [text, setText] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const box = useRef(null);
  const file = useRef(null);

  useEffect(() => {
    let on = true;
    setLoaded(false);
    setEditing(false);
    getLyrics(song.id)
      .then((t) => on && (setText(t), setLoaded(true)))
      .catch(() => on && (setText(""), setLoaded(true)));
    return () => {
      on = false;
    };
  }, [song.id]);

  const parsed = useMemo(() => parseLyrics(text), [text]);
  const at = parsed.synced ? activeLine(parsed.lines, position) : -1;

  useEffect(() => {
    if (!parsed.synced || at < 0) return;
    const line = box.current?.querySelector(`[data-i="${at}"]`);
    line?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [at, parsed.synced]);

  const save = async (value) => {
    await saveLyrics(song.id, value);
    setText(value.trim() ? value : "");
    setEditing(false);
  };
  const pick = async (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (f) save(await f.text());
  };

  if (!loaded) return <div className="lyrics" />;
  if (editing)
    return (
      <div className="lyrics edit">
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={"Paste the words here.\nLines like [00:12.50] Words add timing."} aria-label="Lyrics" autoFocus />
        <div className="quick">
          <button type="button" className="btn primary" onClick={() => save(draft)}>Save</button>
          <button type="button" className="btn" onClick={() => setEditing(false)}>Cancel</button>
          {text && <button type="button" className="btn danger" onClick={() => save("")}>Remove</button>}
        </div>
      </div>
    );
  if (!parsed.lines.length)
    return (
      <div className="lyrics none">
        <FileText size={30} aria-hidden />
        <p>No lyrics for this song yet.</p>
        <small>Paste them, or add a .lrc file named like the song.</small>
        <div className="quick">
          <button type="button" className="btn primary" onClick={() => (setDraft(""), setEditing(true))}>Paste lyrics</button>
          <button type="button" className="btn" onClick={() => file.current.click()}>Add .lrc file</button>
        </div>
        <input ref={file} type="file" accept=".lrc,.txt,text/plain" hidden onChange={pick} />
      </div>
    );
  return (
    <div className={`lyrics ${parsed.synced ? "is-synced" : "is-plain"}`} ref={box} tabIndex={0} aria-label="Lyrics">
      <ol>
        {parsed.lines.map((l, i) => (
          <li key={i} data-i={i} className={i === at ? "on" : i < at ? "past" : ""}>
            {parsed.synced ? (
              <button type="button" onClick={() => seek(l.time)} tabIndex={-1}>{l.text || "…"}</button>
            ) : (
              l.text || <br />
            )}
          </li>
        ))}
      </ol>
      <button type="button" className="chip edit-lyrics" onClick={() => (setDraft(text), setEditing(true))}>
        <Pencil size={14} aria-hidden /> Edit
      </button>
    </div>
  );
}
