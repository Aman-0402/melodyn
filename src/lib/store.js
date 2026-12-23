// Songs on this phone: three IndexedDB stores, so audio never has to go through a server or the repository.
//   songs  -> what the library needs to list a song (no audio)
//   audio  -> the file itself, as a Blob
//   covers -> album art, as a Blob (optional); artist photos live here too, under "artist:<slug>"
//   lyrics -> words of a song as text, plain or with [mm:ss.xx] times (optional)
const NAME = "melodyn";
const STORES = ["songs", "audio", "covers", "lyrics"];

let opened;
function open() {
  opened ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(NAME, 2);
    req.onupgradeneeded = () => {
      const db = req.result;
      // Version 1 had three stores; version 2 adds lyrics. Existing songs stay untouched.
      if (!db.objectStoreNames.contains("songs")) db.createObjectStore("songs", { keyPath: "id" });
      if (!db.objectStoreNames.contains("audio")) db.createObjectStore("audio");
      if (!db.objectStoreNames.contains("covers")) db.createObjectStore("covers");
      if (!db.objectStoreNames.contains("lyrics")) db.createObjectStore("lyrics");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("The library is open in another tab. Close it and try again."));
  });
  return opened;
}

const wrap = (request) => new Promise((resolve, reject) => ((request.onsuccess = () => resolve(request.result)), (request.onerror = () => reject(request.error))));

async function run(stores, mode, work) {
  const db = await open();
  const tx = db.transaction(stores, mode);
  const done = new Promise((resolve, reject) => ((tx.oncomplete = resolve), (tx.onerror = () => reject(tx.error)), (tx.onabort = () => reject(tx.error ?? new Error("Could not save to this phone.")))));
  const result = await work(...stores.map((s) => tx.objectStore(s)));
  await done;
  return result;
}

/**
 * Some browsers cannot keep a Blob in IndexedDB (the write fails or never ends). One throwaway test, once,
 * decides: where Blobs fail, files are kept as raw bytes and turned back into a Blob when read.
 */
let blobsOk;
function canKeepBlobs() {
  blobsOk ??= new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), 2500);
    const done = (ok) => (clearTimeout(timer), resolve(ok));
    try {
      const req = indexedDB.open("melodyn-probe", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("s");
      req.onerror = () => done(false);
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction("s", "readwrite");
        tx.objectStore("s").put(new Blob([new Uint8Array(8)]), "k");
        tx.oncomplete = () => (db.close(), indexedDB.deleteDatabase("melodyn-probe"), done(true));
        tx.onerror = tx.onabort = () => (db.close(), done(false));
      };
    } catch {
      done(false);
    }
  });
  return blobsOk;
}

const pack = async (blob, ok) => (!blob || ok ? blob : { bytes: await blob.arrayBuffer(), type: blob.type });
const unpack = (value) => (value && !(value instanceof Blob) && value.bytes ? new Blob([value.bytes], { type: value.type }) : value);

export const listSongs = () => run(["songs"], "readonly", (songs) => wrap(songs.getAll()));
export const getAudio = (id) => run(["audio"], "readonly", (audio) => wrap(audio.get(id))).then(unpack);
export const getCover = (id) => run(["covers"], "readonly", (covers) => wrap(covers.get(id))).then(unpack);

export const getLyrics = (id) => run(["lyrics"], "readonly", (lyrics) => wrap(lyrics.get(id))).then((v) => v ?? "");
export const getArtistPhoto = (slug) => getCover(`artist:${slug}`);

/** Saves the words of a song, or removes them when `text` is empty. */
export const saveLyrics = (id, text) =>
  run(["lyrics"], "readwrite", async (lyrics) => {
    if (text?.trim()) lyrics.put(text, id);
    else lyrics.delete(id);
  });

export async function saveArtistPhoto(slug, blob) {
  const packed = await pack(blob, await canKeepBlobs());
  return run(["covers"], "readwrite", async (covers) => {
    if (packed) covers.put(packed, `artist:${slug}`);
    else covers.delete(`artist:${slug}`);
  });
}

export async function saveSong(meta, audioBlob, coverBlob, lyricsText = "") {
  const ok = await canKeepBlobs();
  const [a, c] = await Promise.all([pack(audioBlob, ok), pack(coverBlob, ok)]);
  return run(STORES, "readwrite", async (songs, audio, covers, lyrics) => {
    songs.put(meta);
    audio.put(a, meta.id);
    if (c) covers.put(c, meta.id);
    else covers.delete(meta.id);
    if (lyricsText.trim()) lyrics.put(lyricsText, meta.id);
  });
}

export function removeSongs(ids) {
  return run(STORES, "readwrite", async (songs, audio, covers, lyrics) => {
    for (const id of ids) {
      songs.delete(id);
      audio.delete(id);
      covers.delete(id);
      lyrics.delete(id);
    }
  });
}

/** What this app holds and what the phone has left, for the storage meter. */
export async function usage() {
  const songs = await listSongs();
  const used = songs.reduce((sum, s) => sum + (s.size || 0), 0);
  const estimate = (await navigator.storage?.estimate?.().catch(() => null)) ?? {};
  return { songs: songs.length, used, quota: estimate.quota ?? 0, total: estimate.usage ?? used };
}

/** Asks the browser not to clear the songs when the phone runs low on space. */
export const keepSafe = () => navigator.storage?.persist?.().catch(() => false) ?? Promise.resolve(false);
