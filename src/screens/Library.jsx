import { Play, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Empty, AddSongs } from "../components/AddSongs.jsx";
import { ArtistPhoto, CoverArt } from "../components/CoverArt.jsx";
import { SongList } from "../components/SongRow.jsx";
import { useLibrary } from "../context/LibraryContext.jsx";
import { usePlayer } from "../context/PlayerContext.jsx";
import { go } from "../hooks/useRoute.js";
import { formatSize, groupSongs, sortSongs } from "../lib/library.js";
import { tilt } from "../lib/tilt.js";
import credits from "../data/credits.json";
import { builtAt, checkForUpdate } from "../lib/update.js";
import { readPrefs, writePrefs } from "../lib/prefs.js";

const SORTS = [
  { id: "title", label: "Title" },
  { id: "artist", label: "Artist" },
  { id: "album", label: "Album" },
];
const VIEWS = [
  { id: "songs", label: "Songs" },
  { id: "artists", label: "Artists" },
  { id: "albums", label: "Albums" },
];

const UPDATE_TEXT = {
  checking: "Checking for a new version…",
  latest: "You have the latest version.",
  updating: "New version found. Updating now…",
  offline: "No connection. Try again when you are online.",
  unsupported: "Updates are checked in the installed app or the live site, not in this view.",
  failed: "Could not check. Try again in a moment.",
};

function AppVersion() {
  const [state, setState] = useState(null);
  const check = async () => {
    setState("checking");
    setState(await checkForUpdate());
  };
  return (
    <section className="storage" aria-labelledby="h-version">
      <h2 id="h-version">This app</h2>
      <p className="hint">Melodyn{builtAt ? `, version of ${builtAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}` : ""}.</p>
      <button type="button" className="btn" onClick={check} disabled={state === "checking" || state === "updating"}>
        <RefreshCw size={18} aria-hidden /> Check for updates
      </button>
      <p className="hint" role="status" aria-live="polite">{state ? UPDATE_TEXT[state] : ""}</p>
    </section>
  );
}

function OpeningOptions() {
  const [on, setOn] = useState(() => readPrefs().opening !== false);
  const [sound, setSound] = useState(() => readPrefs().openSound !== false);
  return (
    <section className="storage" aria-labelledby="h-opening">
      <h2 id="h-opening">Opening</h2>
      <label className="switch">
        <input type="checkbox" checked={on} onChange={(e) => { setOn(e.target.checked); writePrefs({ opening: e.target.checked }); }} />
        <span>
          Opening animation
          <small>A record lands, the M draws itself and the name rises, each time the app starts. Skipped when your phone asks for less motion.</small>
        </span>
      </label>
      <label className="switch">
        <input type="checkbox" checked={sound} onChange={(e) => { setSound(e.target.checked); writePrefs({ openSound: e.target.checked }); }} />
        <span>
          Opening sound
          <small>A short chime. Some phones only allow sound after the first touch.</small>
        </span>
      </label>
      <button type="button" className="btn" onClick={() => dispatchEvent(new Event("melodyn:opening"))}>
        <Play size={18} aria-hidden /> Play the opening
      </button>
    </section>
  );
}

/** Songs released under Creative Commons licenses must name their makers and license; this is that list. */
function Credits() {
  if (!credits.length) return null;
  return (
    <section className="storage credits" aria-labelledby="h-credits">
      <h2 id="h-credits">Free music credits</h2>
      <p className="hint">These songs are shared under Creative Commons licenses. Thank you to the people who made them.</p>
      <ul>
        {credits.map((c) => (
          <li key={c.id}>
            <strong>{c.title}</strong> by {c.by}.{" "}
            <a href={c.licenseUrl || c.source} target="_blank" rel="noreferrer">{c.license}</a>
            {" · "}
            <a href={c.source} target="_blank" rel="noreferrer">Source</a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Storage() {
  const { usage: getUsage, imported, songs, liveBars, setLiveBars, ready } = useLibrary();
  const [u, setU] = useState(null);
  useEffect(() => {
    getUsage().then(setU).catch(() => {});
  }, [getUsage, imported]);
  if (!ready) return null;
  const pct = u?.quota ? Math.min(100, (u.used / u.quota) * 100) : 0;
  return (
    <section className="storage" aria-labelledby="h-storage">
      <h2 id="h-storage">On this phone</h2>
      <p className="hint">
        {imported.length} {imported.length === 1 ? "song" : "songs"} kept in the app{u ? `, using ${formatSize(u.used)}` : ""}.
        {u?.quota ? ` Room for about ${formatSize(Math.max(0, u.quota - u.used))} more.` : ""}
      </p>
      {u?.quota > 0 && (
        <span className="meter" role="img" aria-label={`${Math.round(pct)} percent of storage used`}>
          <i style={{ width: `${Math.max(1.5, pct)}%` }} />
        </span>
      )}
      <label className="switch">
        <input type="checkbox" checked={liveBars} onChange={(e) => setLiveBars(e.target.checked)} />
        <span>
          Bars that follow the music
          <small>Off by default on phones so music keeps playing with the screen locked. Turn on to see them.</small>
        </span>
      </label>
      <p className="hint">{songs.length - imported.length > 0 ? `${songs.length - imported.length} listed in songs.json are waiting for their files.` : ""}</p>
    </section>
  );
}

export function Library() {
  const { songs, ready } = useLibrary();
  const { playList } = usePlayer();
  const [view, setView] = useState(() => readPrefs().libraryView ?? "songs");
  const [sort, setSort] = useState(() => readPrefs().librarySort ?? "title");
  useEffect(() => writePrefs({ libraryView: view, librarySort: sort }), [view, sort]);

  if (!ready) return <div className="page" />;
  if (!songs.length)
    return (
      <div className="page">
        <h1>Library</h1>
        <Empty title="No songs yet">Add audio files named like “Artist - Title.mp3”. Melodyn reads the artist, title, album and cover from them.</Empty>
        <Storage />
      <Credits />
      <OpeningOptions />
      <AppVersion />
      </div>
    );
  const sorted = sortSongs(songs, sort);
  const ids = sorted.map((s) => s.id);
  return (
    <div className="page">
      <div className="page-head">
        <h1>Library</h1>
        <AddSongs compact />
      </div>
      <div className="seg" role="tablist" aria-label="Show">
        {VIEWS.map((v) => (
          <button key={v.id} type="button" role="tab" aria-selected={view === v.id} className={view === v.id ? "on" : ""} onClick={() => setView(v.id)}>
            {v.label}
          </button>
        ))}
      </div>

      {view === "songs" && (
        <>
          <div className="sorter">
            <span>Sort by</span>
            {SORTS.map((s) => (
              <button key={s.id} type="button" className={`chip ${sort === s.id ? "lit" : ""}`} aria-pressed={sort === s.id} onClick={() => setSort(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          <SongList songs={sorted} onPlay={(s) => playList(ids, s.id)} />
        </>
      )}

      {view === "artists" && (
        <ul className="tiles">
          {groupSongs(songs, "artist").map((a) => (
            <li key={a.slug}>
              <button type="button" className="lean" {...tilt} onClick={() => go("artist", a.slug)}>
                <ArtistPhoto artist={a} className="round" />
                <strong>{a.name}</strong>
                <small>{a.count} {a.count === 1 ? "song" : "songs"}</small>
              </button>
            </li>
          ))}
        </ul>
      )}

      {view === "albums" && (
        <ul className="tiles">
          {groupSongs(songs, "album").map((a) => (
            <li key={a.slug}>
              <button type="button" className="lean" {...tilt} onClick={() => go("album", a.slug)}>
                <CoverArt song={a.songs[0]} />
                <strong>{a.name}</strong>
                <small>{a.songs[0].artist}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Storage />
      <Credits />
      <OpeningOptions />
      <AppVersion />
    </div>
  );
}
