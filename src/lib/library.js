// Plain functions with no DOM, so `node --test` can check them.

/** A lowercase, dash-separated name safe for ids, addresses and file names. */
export const slug = (text) =>
  String(text ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const makeId = (artist, title) => slug(`${artist} ${title}`) || "song";

/**
 * "Artist - Title.mp3" gives the artist and the title. The split is at the first " - ",
 * or at the first "-" when there is no spaced one. A name with no dash has no known artist.
 */
export function parseFileName(file) {
  const base = String(file ?? "").replace(/\.[^.\\/]+$/, "").replace(/_/g, " ").replace(/\s+/g, " ").trim();
  let at = base.indexOf(" - ");
  let width = 3;
  if (at < 0) {
    at = base.indexOf("-");
    width = 1;
  }
  const artist = at > 0 ? base.slice(0, at).trim() : "";
  const title = at > 0 ? base.slice(at + width).trim() : base;
  const named = artist && title;
  const finalArtist = named ? artist : "Unknown artist";
  const finalTitle = named ? title : base || "Untitled";
  return { artist: finalArtist, title: finalTitle, known: Boolean(named), id: makeId(finalArtist, finalTitle) };
}

/**
 * The library: songs listed in songs.json joined with the songs imported on this phone.
 * A listed song is playable when audio with the same file name (or id) is on the phone.
 */
export function mergeSongs(listed, imported) {
  const byFile = new Map(imported.map((s) => [s.file, s]));
  const byId = new Map(imported.map((s) => [s.id, s]));
  const out = new Map();
  for (const s of listed) {
    const have = byFile.get(s.file) ?? byId.get(s.id);
    out.set(s.id, { album: "", cover: "", duration: 0, ...s, ...(have ? { ...have, ...definedOnly(s) } : {}), id: have ? have.id : s.id, available: Boolean(have) || Boolean(s.stream), onPhone: Boolean(have), listed: true });
  }
  for (const s of imported) if (![...out.values()].some((x) => x.id === s.id)) out.set(s.id, { album: "", cover: "", duration: 0, ...s, available: true, onPhone: true, listed: false });
  return [...out.values()];
}

const definedOnly = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== ""));

const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });
const by = (key) => (a, b) => collator.compare(a[key] || "", b[key] || "") || collator.compare(a.title, b.title);

export function sortSongs(songs, key = "title") {
  const k = key === "artist" || key === "album" ? key : "title";
  return [...songs].sort(by(k));
}

/** Songs grouped by `artist` or `album`, each group with its songs, a cover to show and a slug. */
export function groupSongs(songs, key) {
  const groups = new Map();
  for (const s of songs) {
    const name = (s[key] || "").trim() || (key === "artist" ? "Unknown artist" : "Singles");
    const g = groups.get(name) ?? { name, slug: slug(name) || "unknown", songs: [], artist: s.artist };
    g.songs.push(s);
    groups.set(name, g);
  }
  return [...groups.values()].map((g) => ({ ...g, songs: sortSongs(g.songs, "title"), count: g.songs.length })).sort((a, b) => collator.compare(a.name, b.name));
}

/** Every word of the search must appear in the title, the artist or the album. */
export function searchSongs(songs, query) {
  const words = String(query ?? "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return songs.filter((s) => {
    const hay = `${s.title} ${s.artist} ${s.artists ?? ""} ${s.album}`.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
    return words.every((w) => hay.includes(w));
  });
}

/** The same song all day, a different one tomorrow: the day's date picks it, so nothing needs to be saved. */
export function songOfTheDay(songs, date = new Date()) {
  if (!songs.length) return null;
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  let h = 2166136261; // FNV-1a: a small, even spread from a short text
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const ordered = [...songs].sort((a, b) => (a.id < b.id ? -1 : 1));
  return ordered[h % ordered.length];
}

export function formatTime(seconds) {
  const s = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
}

export function formatSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 MB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 / 1024).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

/** A number from 0 to 359 that is always the same for the same text. */
export function hueOf(text) {
  let h = 2166136261;
  for (const ch of String(text ?? "")) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
  return h % 360;
}

export function initials(name) {
  const words = String(name ?? "").trim().split(/\s+/).filter(Boolean);
  return ((words[0]?.[0] ?? "") + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase() || "♪";
}

/* ---------- The queue ---------- */

/** Fisher-Yates, with a random function that can be swapped for a seeded one in tests. */
export function shuffled(list, rng = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** The play order for a list: as it is, or shuffled with the song being played kept first. */
export function buildOrder(base, currentId, shuffle, rng = Math.random) {
  if (!shuffle) return [...base];
  const rest = base.filter((id) => id !== currentId);
  return base.includes(currentId) ? [currentId, ...shuffled(rest, rng)] : shuffled(base, rng);
}

/**
 * Where to go next. `auto` is true when a song ended by itself: repeat-one then replays it, and with repeat
 * off the queue stops after the last song (-1). The next button always moves on, and wraps round at the end.
 */
export function nextIndex(index, length, repeat, auto) {
  if (!length) return -1;
  if (auto && repeat === "one") return index;
  if (index + 1 < length) return index + 1;
  return auto && repeat === "off" ? -1 : 0;
}

/** Previous goes back to the start of a song that has played a while, otherwise to the song before it. */
export function prevIndex(index, length, position, repeat = "off") {
  if (!length) return -1;
  if (position > 3) return index;
  if (index > 0) return index - 1;
  return repeat === "all" ? length - 1 : 0;
}

export const nextRepeat = (repeat) => (repeat === "off" ? "all" : repeat === "all" ? "one" : "off");
