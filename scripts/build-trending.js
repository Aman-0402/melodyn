// Adds the next songs of a chart to src/data/trending.json, ten at a time.
//
//   npm run trending                          next 10 of the India Bollywood chart
//   npm run trending -- --chart global        next 10 of the worldwide chart (English songs)
//   npm run trending -- --search "Arijit Singh" --count 10   top songs for any name or word
//
// The data comes from Apple's public chart and search pages. Each song keeps its title, artists, album, a link to
// the full song in Apple Music, Apple's own 30 second preview address, and a small cover that is saved to
// public/trending. No song file is downloaded: the preview streams from Apple, and only that.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const CHARTS = {
  bollywood: { label: "Trending Bollywood", country: "in", url: "https://itunes.apple.com/in/rss/topsongs/limit=100/genre=1263/json" },
  global: { label: "Trending worldwide", country: "us", url: "https://itunes.apple.com/us/rss/topsongs/limit=100/json" },
};

const args = process.argv.slice(2);
const flag = (name) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined);
const count = Number(flag("count")) || 10;
const search = flag("search");
const chartId = search ? `search:${search}` : flag("chart") ?? "bollywood";
const chart = search ? { label: `Top songs for ${search}`, country: "in" } : CHARTS[chartId];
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

let ids;
if (search) {
  const found = await get(`https://itunes.apple.com/search?term=${encodeURIComponent(search)}&country=${chart.country}&entity=song&limit=50`);
  ids = found.results.map((r) => r.trackId);
} else {
  const feed = await get(chart.url);
  ids = feed.feed.entry.map((e) => Number(e.id.attributes["im:id"]));
}
const next = ids.filter((id) => !known.has(id)).slice(0, count);
if (!next.length) {
  console.log("Nothing new in that chart: every song in it is already in trending.json.");
  process.exit(0);
}

const looked = await get(`https://itunes.apple.com/lookup?id=${next.join(",")}&country=${chart.country}`);
const byId = new Map(looked.results.filter((r) => r.wrapperType === "track").map((r) => [r.trackId, r]));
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
  const art = await fetch(r.artworkUrl100.replace("100x100bb", "400x400bb"));
  if (!art.ok) {
    console.warn(`Skipped ${r.trackName}: no cover.`);
    continue;
  }
  await writeFile(resolve(`public/trending/${id}.jpg`), Buffer.from(await art.arrayBuffer()));
  have.push({
    id: `apple-${id}`,
    trackId: id,
    title: r.trackName,
    artist: names(r.artistName),
    artists: r.artistName,
    album: r.collectionName.replace(/\s+-\s+(Single|EP)$/i, ""),
    cover: `trending/${id}.jpg`,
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
