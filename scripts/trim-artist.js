// Cleans one artist's group in src/data/trending.json after `npm run trending -- --artist`.
// Keeps a song only if the artist is credited on it, drops remixes, mashups, reprises and repeat copies of the same
// song, deletes covers nothing uses any more, and lists what it removed in trending-skip.json.
//   node scripts/trim-artist.js "Arijit Singh" "arijit singh"      (group label, then a name to look for in the credits)
import fs from "node:fs";

const [label, name] = process.argv.slice(2);
if (!label || !name) {
  console.error('Usage: node scripts/trim-artist.js "<group label>" "<name in the credits>"');
  process.exit(1);
}
const file = "src/data/trending.json";
const skipFile = "src/data/trending-skip.json";
const all = JSON.parse(fs.readFileSync(file, "utf8"));
const skip = JSON.parse(fs.readFileSync(skipFile, "utf8"));
const credited = (x) => (x.artists || x.artist).toLowerCase().includes(name.toLowerCase());
const versionWord = /remix|mashup|reprise|version 1|bonus track|dream projekt|lofi|lo-fi|slowed|reverb|instrumental|karaoke|unplugged|acoustic/i;
const norm = (t) => t.replace(/\(.*?\)|\[.*?\]/g, "").replace(/\s+-\s+.*$/, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const group = all.filter((x) => x.chartLabel === label);
// Prefer the copy whose album is the single itself, else the first one seen.
const order = [...group].sort((a, b) => (norm(b.album) === norm(b.title)) - (norm(a.album) === norm(a.title)));
const seen = new Set();
const keep = new Set();
const dropped = [];
for (const x of order) {
  const k = norm(x.title);
  if (!credited(x) || versionWord.test(x.title) || seen.has(k)) dropped.push(x);
  else {
    seen.add(k);
    keep.add(x.id);
  }
}
const result = all.filter((x) => x.chartLabel !== label || keep.has(x.id));
fs.writeFileSync(file, JSON.stringify(result, null, 2) + "\n");
skip.skip = [...new Set([...skip.skip, ...dropped.map((x) => x.trackId)])];
fs.writeFileSync(skipFile, JSON.stringify(skip, null, 2) + "\n");
const used = new Set(result.map((x) => x.cover.split("/").pop()));
let removed = 0;
for (const f of fs.readdirSync("public/trending")) if (!used.has(f)) (fs.unlinkSync(`public/trending/${f}`), removed++);
console.log(`${label}: kept ${keep.size}, dropped ${dropped.length}, ${result.length} songs in all, ${removed} covers deleted.`);
