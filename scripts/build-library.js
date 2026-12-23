// Builds src/data/songs.json from the audio files in ./public/music (or the folder you pass).
//
//   npm run library                   reads ./public/music: those songs are published and stream from the site
//   npm run library -- "D:/My Music"  reads another folder: a list only, the files are added on each phone
//   npm run library -- --covers       also saves each song's embedded cover into public/covers
//
// Files are named "Artist - Title.mp3". A song found in public/music gets a `stream` address, so every device
// can play it over the internet. A song from any other folder is only listed, and its file is added by hand.
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { extname, join, relative, resolve, sep } from "node:path";
import { parseFile, selectCover } from "music-metadata";
import { parseFileName } from "../src/lib/library.js";

const AUDIO = new Set([".mp3", ".m4a", ".aac", ".flac", ".wav", ".ogg", ".oga", ".opus"]);
const args = process.argv.slice(2);
const wantCovers = args.includes("--covers");
const folder = resolve(args.find((a) => !a.startsWith("--")) ?? "public/music");
const hosted = folder === resolve("public/music");
const out = resolve("src/data/songs.json");

async function walk(dir) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await walk(path)));
    else if (AUDIO.has(extname(entry.name).toLowerCase())) found.push({ path, name: entry.name });
  }
  return found;
}

let files;
try {
  files = await walk(folder);
} catch {
  console.error(`Could not read the folder ${folder}. Make the folder public/music and put your songs in it.`);
  process.exit(1);
}

if (wantCovers) await mkdir(resolve("public/covers"), { recursive: true });

const songs = [];
const seen = new Map();
for (const { path, name } of files.sort((a, b) => a.name.localeCompare(b.name))) {
  const named = parseFileName(name);
  let tags = {};
  try {
    tags = await parseFile(path, { skipPostHeaders: true });
  } catch {
    console.warn(`Could not read the tags in ${name}. Using the file name only.`);
  }
  const artist = named.known ? named.artist : tags.common?.artist || named.artist;
  const title = named.known ? named.title : tags.common?.title || named.title;
  let id = named.known ? named.id : parseFileName(`${artist} - ${title}`).id;
  if (seen.has(id)) {
    // Two files with the same artist and title: keep both, tell them apart.
    seen.set(id, seen.get(id) + 1);
    id = `${id}-${seen.get(id)}`;
  } else seen.set(id, 1);

  let cover = "";
  const picture = selectCover(tags.common?.picture);
  if (wantCovers && picture) {
    const ext = picture.format.includes("png") ? "png" : "jpg";
    await writeFile(resolve(`public/covers/${id}.${ext}`), picture.data);
    cover = `covers/${id}.${ext}`;
  }
  const song = { id, title, artist, album: tags.common?.album ?? "", file: name, cover, duration: Math.round(tags.format?.duration ?? 0) };
  if (hosted) song.stream = relative(folder, path).split(sep).map(encodeURIComponent).join("/").replace(/^/, "music/");
  songs.push(song);
}

await writeFile(out, JSON.stringify(songs, null, 2) + "\n");
console.log(`${songs.length} ${songs.length === 1 ? "song" : "songs"} written to src/data/songs.json from ${folder}`);
if (!songs.length) console.log("No audio files found. Put files named like \"Artist - Title.mp3\" in public/music.");
