// Adding songs: read each chosen file, work out who and what it is, and keep it on this phone.
import { makeId, parseFileName } from "./library.js";
import { keepSafe, saveSong } from "./store.js";

export const ACCEPT = "audio/*,.mp3,.m4a,.aac,.flac,.wav,.ogg,.opus";
const AUDIO = /\.(mp3|m4a|aac|flac|wav|ogg|oga|opus|weba|webm)$/i;
export const looksLikeAudio = (file) => file.type.startsWith("audio/") || AUDIO.test(file.name);

/** Length of a file in seconds, read by the browser when no tags give it. */
function lengthOf(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    let done = (n) => (URL.revokeObjectURL(url), resolve(Number.isFinite(n) ? Math.round(n) : 0));
    const timer = setTimeout(() => done(0), 4000); // a file the browser cannot read must not hold up the rest
    const finish = done;
    done = (n) => (clearTimeout(timer), finish(n));
    audio.preload = "metadata";
    audio.onloadedmetadata = () => done(audio.duration);
    audio.onerror = () => done(0);
    audio.src = url;
  });
}

/** Tags from inside the file (album, cover, length). The reader is loaded only now, when songs are added. */
async function readTags(file) {
  try {
    const { parseBlob, selectCover } = await import("music-metadata");
    const tags = await parseBlob(file, { skipPostHeaders: true });
    const picture = selectCover(tags.common.picture);
    return {
      title: tags.common.title,
      artist: tags.common.artist,
      album: tags.common.album,
      duration: tags.format.duration,
      cover: picture ? new Blob([picture.data], { type: picture.format }) : null,
    };
  } catch {
    return {};
  }
}

/**
 * Keeps one file. The artist and title come from the name ("Artist - Title.mp3") so the id is the same as the one
 * songs.json uses; the tags fill in the album, the cover and the length, and name songs whose file name has no dash.
 */
export async function importFile(file) {
  const tags = await readTags(file);
  const named = parseFileName(file.name);
  const artist = named.known ? named.artist : tags.artist || named.artist;
  const title = named.known ? named.title : tags.title || named.title;
  const meta = {
    id: named.known ? named.id : makeId(artist, title),
    title,
    artist,
    album: tags.album || "",
    file: file.name,
    duration: Math.round(tags.duration || 0) || (await lengthOf(file)),
    size: file.size,
    addedAt: Date.now(),
    cover: tags.cover ? "stored" : "",
  };
  await saveSong(meta, file, tags.cover);
  return meta;
}

/** Keeps each audio file in turn and reports progress. Files that are not audio are counted, not kept. */
export async function importFiles(files, onProgress = () => {}) {
  const list = [...files];
  const kept = [];
  let skipped = 0;
  let failed = 0;
  void keepSafe();
  for (let i = 0; i < list.length; i++) {
    onProgress(i, list.length, list[i].name);
    if (!looksLikeAudio(list[i])) {
      skipped++;
      continue;
    }
    try {
      kept.push(await importFile(list[i]));
    } catch {
      failed++;
    }
  }
  onProgress(list.length, list.length, "");
  return { kept, skipped, failed };
}
