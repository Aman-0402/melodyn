// Adds the next songs of a chart to src/data/trending.json, ten at a time.
//
//   npm run trending                          next 10 of the India Bollywood chart
//   npm run trending -- --chart global        next 10 of the worldwide chart (English songs)
//   npm run trending -- --search "Arijit Singh" --count 10   top songs for any name or word
//   npm run trending -- --list reels-english                 a hand-picked list in scripts/trending-lists.json
//   npm run trending -- --artist 479406160 --label "Yo Yo Honey Singh"   every song Apple lists for one artist (id is in the artist's Apple Music link)
//
// The data comes from Apple's public chart and search pages. Each song keeps its title, artists, album, a link to
// the full song in Apple Music, Apple's own 30 second preview address, and a small cover that is saved to
// public/trending. No song file is downloaded: the preview streams from Apple, and only that.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const CHARTS = {
  bollywood: { label: "Trending Bollywood", country: "in", url: "https://itunes.apple.com/in/rss/topsongs/limit=100/genre=1263/json" },
  global: { label: "Trending worldwide", country: "us", url: "https://itunes.apple.com/us/rss/topsongs/limit=100/json" },
};

const args = process.argv.slice(2);
const flag = (name) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined);
const search = flag("search");
const listName = flag("list");
const artist = flag("artist");
const count = Number(flag("count")) || (artist ? 200 : 10);
const lists = JSON.parse(await readFile(resolve("scripts/trending-lists.json"), "utf8"));
const chartId = artist ? `artist:${artist}` : listName ? `list:${listName}` : search ? `search:${search}` : flag("chart") ?? "bollywood";
const chart = artist
  ? { label: flag("label") ?? `Songs by artist ${artist}`, country: "in" }
  : listName
    ? { label: lists[listName]?.label, country: "in" }
    : search
      ? { label: `Top songs for ${search}`, country: "in" }
      : CHARTS[chartId];
if (!chart) {
  console.error(`Unknown chart. Use one of: ${Object.keys(CHARTS).join(", ")}, or --search "name".`);
  process.exit(1);
}

const file = resolve("src/data/trending.json");
const have = JSON.parse(await readFile(file, "utf8").catch(() => "[]"));
// Songs taken out by hand are listed in trending-skip.json so they do not come back.
const skipped = JSON.parse(await readFile(resolve("src/data/trending-skip.json"), "utf8").catch(() => "{}")).skip ?? [];
const known = new Set([...have.map((s) => s.trackId), ...skipped]);

const get = async (url) => {
  const res = await fetch(url, { headers: { "user-agent": "melodyn-trending" } });
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  return res.json();
};

let next;
let byId;
if (artist) {
  // Everything Apple lists for one artist (the first result is the artist, the rest are songs).
  const found = await get(`https://itunes.apple.com/lookup?id=${artist}&entity=song&limit=200&country=${chart.country}`);
  const tracks = found.results.filter((r) => r.wrapperType === "track" && r.previewUrl);
  byId = new Map(tracks.map((r) => [r.trackId, r]));
  next = tracks.map((r) => r.trackId).filter((id) => !known.has(id)).slice(0, count);
} else if (listName) {
  if (!lists[listName]) {
    console.error(`No list called ${listName}. Lists: ${Object.keys(lists).join(", ")}`);
    process.exit(1);
  }
  // One search per line, first song that has a preview. The match is printed so it can be checked by eye.
  byId = new Map();
  next = [];
  for (const q of lists[listName].queries) {
    const found = await get(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&country=${chart.country}&entity=song&limit=5`);
    const hit = found.results.find((r) => r.previewUrl && !known.has(r.trackId));
    if (!hit) {
      console.warn(`No match for "${q}".`);
      continue;
    }
    console.log(`"${q}" -> ${hit.artistName} - ${hit.trackName}`);
    if (!byId.has(hit.trackId)) next.push(hit.trackId);
    byId.set(hit.trackId, hit);
  }
} else {
  let ids;
  if (search) {
    const found = await get(`https://itunes.apple.com/search?term=${encodeURIComponent(search)}&country=${chart.country}&entity=song&limit=50`);
    ids = found.results.map((r) => r.trackId);
  } else {
    const feed = await get(chart.url);
    ids = feed.feed.entry.map((e) => Number(e.id.attributes["im:id"]));
  }
  next = ids.filter((id) => !known.has(id)).slice(0, count);
  if (next.length) {
    const looked = await get(`https://itunes.apple.com/lookup?id=${next.join(",")}&country=${chart.country}`);
    byId = new Map(looked.results.filter((r) => r.wrapperType === "track").map((r) => [r.trackId, r]));
  }
}
if (!next.length) {
  console.log("Nothing new there: every song found is already in trending.json.");
  process.exit(0);
}
await mkdir(resolve("public/trending"), { recursive: true });

const names = (artist) => {
  const all = artist.split(/,\s*|\s+&\s+/).filter(Boolean);
  return all.length > 2 ? `${all[0]}, ${all[1]} & more` : all.join(" & ");
};

let added = 0;
for (const id of next) {
  const r = byId.get(id);
  if (!r?.previewUrl) {
    console.warn(`Skipped ${id}: no preview from Apple.`);
    continue;
  }
  // Songs of one album share a cover file.
  const coverName = createHash("sha1").update(r.artworkUrl100.split("/image/thumb/")[1] ?? r.artworkUrl100).digest("hex").slice(0, 12);
  if (!existsSync(resolve(`public/trending/${coverName}.jpg`))) {
    const art = await fetch(r.artworkUrl100.replace("100x100bb", "400x400bb"));
    if (!art.ok) {
      console.warn(`Skipped ${r.trackName}: no cover.`);
      continue;
    }
    await writeFile(resolve(`public/trending/${coverName}.jpg`), Buffer.from(await art.arrayBuffer()));
  }
  have.push({
    id: `apple-${id}`,
    trackId: id,
    title: r.trackName,
    artist: names(r.artistName),
    artists: r.artistName,
    album: r.collectionName.replace(/\s+-\s+(Single|EP)$/i, ""),
    cover: `trending/${coverName}.jpg`,
    duration: 30,
    stream: r.previewUrl,
    store: r.trackViewUrl,
    chart: chartId,
    chartLabel: chart.label,
    year: (r.releaseDate ?? "").slice(0, 4),
  });
  added++;
  console.log(`+ ${names(r.artistName)} - ${r.trackName}`);
}
await writeFile(file, JSON.stringify(have, null, 2) + "\n");
console.log(`${added} added, ${have.length} in all (${chart.label}).`);
