// Builds src/data/songs.json from the audio files in ./public/music (or the folder you pass).
//
//   npm run library                   reads ./public/music: those songs are published and stream from the site
//   npm run library -- "D:/My Music"  reads another folder: a list only, the files are added on each phone
//   npm run library -- --covers       also saves each song's embedded cover into public/covers
//   Songs with no album tag get one from albums.json in the same folder ("Artist - Title": "Album").
//   A picture named like the song (Artist - Title.jpg, .png or .webp), beside it or in public/covers, is its cover.
//
// Files are named "Artist - Title.mp3". A song found in public/music gets a `stream` address, so every device
// can play it over the internet. A song from any other folder is only listed, and its file is added by hand.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { basename, dirname, extname, join, relative, resolve, sep } from "node:path";
import { parseFile, selectCover } from "music-metadata";
import { parseFileName } from "../src/lib/library.js";

const IMAGES = [".jpg", ".jpeg", ".png", ".webp"];
const AUDIO = new Set([".mp3", ".m4a", ".aac", ".flac", ".wav", ".ogg", ".oga", ".opus"]);
const args = process.argv.slice(2);
const wantCovers = args.includes("--covers");
const folder = resolve(args.find((a) => !a.startsWith("--")) ?? "public/music");
const hosted = folder === resolve("public/music");
const out = resolve("src/data/songs.json");

/**
 * A path made safe for a web address, one piece at a time. Characters that are allowed in a path (& , + = @ $ ; :) stay as they
 * are: Vite's own server only understands those unescaped, so "Noor, Khan & Madhurxo - Aarzu.mp3" would not play there if written with %26.
 */
const webPath = (parts) => parts.map((p) => encodeURIComponent(p).replace(/%(26|2C|2B|3D|40|24|3B|3A)/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))).join("/");

async function walk(dir) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await walk(path)));
    else if (AUDIO.has(extname(entry.name).toLowerCase())) found.push({ path, name: entry.name });
  }
  return found;
}

// public/music/albums.json: { "Artist - Title": "Album name" } for songs whose files carry no album tag.
const albumsFile = join(folder, "albums.json");
const albums = existsSync(albumsFile) ? Object.fromEntries(Object.entries(JSON.parse(readFileSync(albumsFile, "utf8"))).map(([k, v]) => [k.toLowerCase(), v])) : {};

const lists = new Map();
/** The picture named like a song (same name, any case of .jpg .jpeg .png .webp), if one sits beside it or in public/covers. */
function pictureFor(songPath) {
  const stem = basename(songPath, extname(songPath)).toLowerCase();
  for (const dir of [dirname(songPath), resolve("public/covers")]) {
    if (!lists.has(dir)) lists.set(dir, existsSync(dir) ? readdirSync(dir) : []);
    const hit = lists.get(dir).find((f) => IMAGES.includes(extname(f).toLowerCase()) && basename(f, extname(f)).toLowerCase() === stem);
    const full = hit && join(dir, hit);
    // Only pictures inside public/ are published with the site.
    if (full && !relative(resolve("public"), full).startsWith("..")) return webPath(relative(resolve("public"), full).split(sep));
  }
  return "";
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

  let cover = pictureFor(path);
  const picture = selectCover(tags.common?.picture);
  if (!cover && wantCovers && picture) {
    const ext = picture.format.includes("png") ? "png" : "jpg";
    await writeFile(resolve(`public/covers/${id}.${ext}`), picture.data);
    cover = `covers/${id}.${ext}`;
  }
  const song = { id, title, artist, album: tags.common?.album || albums[basename(name, extname(name)).toLowerCase()] || "", file: name, cover, duration: Math.round(tags.format?.duration ?? 0) };
  if (hosted) song.stream = "music/" + webPath(relative(folder, path).split(sep));
  songs.push(song);
}

await writeFile(out, JSON.stringify(songs, null, 2) + "\n");
console.log(`${songs.length} ${songs.length === 1 ? "song" : "songs"} written to src/data/songs.json from ${folder}`);
if (!songs.length) console.log("No audio files found. Put files named like \"Artist - Title.mp3\" in public/music.");
