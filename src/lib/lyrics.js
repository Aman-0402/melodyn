// Words of a song. Plain text shows as it is; lines with [mm:ss.xx] times are followed as the song plays.

const TIME = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

/** `{ synced, lines: [{ time, text }] }`. `time` is seconds, or null in plain lyrics. */
export function parseLyrics(source) {
  const text = String(source ?? "").replace(/\r/g, "");
  let offset = 0;
  const offsetTag = text.match(/\[offset:\s*([+-]?\d+)\]/i);
  if (offsetTag) offset = Number(offsetTag[1]) / 1000;
  const timed = [];
  const plain = [];
  for (const raw of text.split("\n")) {
    if (/^\[[a-z]{2,}:[^\]]*\]\s*$/i.test(raw.trim())) continue; // [ar:Artist], [ti:Title], [offset:...]
    const stamps = [...raw.matchAll(TIME)];
    const words = raw.replace(TIME, "").trim();
    if (stamps.length) {
      for (const m of stamps) {
        const fraction = m[3] ? Number(m[3]) / 10 ** m[3].length : 0;
        timed.push({ time: Math.max(0, Number(m[1]) * 60 + Number(m[2]) + fraction + offset), text: words });
      }
    } else plain.push({ time: null, text: raw.trim() });
  }
  if (timed.length) return { synced: true, lines: timed.sort((a, b) => a.time - b.time) };
  while (plain.length && !plain[0].text) plain.shift();
  while (plain.length && !plain.at(-1).text) plain.pop();
  return { synced: false, lines: plain };
}

/** Index of the line being sung at `seconds`, or -1 before the first line. */
export function activeLine(lines, seconds) {
  let low = 0;
  let high = lines.length - 1;
  let found = -1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (lines[mid].time <= seconds) (found = mid), (low = mid + 1);
    else high = mid - 1;
  }
  return found;
}

/** Lyrics tags inside a file (music-metadata's `common.lyrics`) as text a person could edit. */
export function lyricsFromTags(lyrics) {
  if (!Array.isArray(lyrics) || !lyrics.length) return "";
  const first = lyrics[0];
  if (typeof first === "string") return first;
  if (first?.syncText?.length) {
    const stamp = (ms) => {
      const s = ms / 1000;
      return `[${String(Math.floor(s / 60)).padStart(2, "0")}:${(s % 60).toFixed(2).padStart(5, "0")}]`;
    };
    return first.syncText.map((l) => `${stamp(l.timestamp ?? 0)}${l.text}`).join("\n");
  }
  return first?.text ?? "";
}
