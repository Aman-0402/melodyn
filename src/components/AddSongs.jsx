import { useRef } from "react";
import { FolderPlus, Sparkles } from "lucide-react";
import { useLibrary } from "../context/LibraryContext.jsx";
import { ACCEPT } from "../lib/import.js";

/** The button that brings audio files from the phone into the app, plus the sample songs. */
export function AddSongs({ withSamples = false, compact = false }) {
  const { addSongs, addSampleSongs, progress } = useLibrary();
  const input = useRef(null);
  const busy = Boolean(progress);
  return (
    <div className={`add ${compact ? "compact" : ""}`}>
      <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={(e) => { const files = [...e.target.files]; e.target.value = ""; if (files.length) addSongs(files); }} />
      <button type="button" className="btn primary" disabled={busy} onClick={() => input.current.click()}>
        <FolderPlus size={20} aria-hidden /> Add songs
      </button>
      {withSamples && (
        <button type="button" className="btn" disabled={busy} onClick={addSampleSongs}>
          <Sparkles size={20} aria-hidden /> Try sample songs
        </button>
      )}
    </div>
  );
}

export function Empty({ title, children, samples = true }) {
  return (
    <section className="empty">
      <div className="empty-art" aria-hidden>
        <i /><i /><i />
      </div>
      <h2>{title}</h2>
      <p>{children}</p>
      <AddSongs withSamples={samples} />
    </section>
  );
}
