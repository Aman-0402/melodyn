// Pictures for songs: a cover from the phone's storage, the cover path in songs.json, or none.
import { drawCover } from "./cover.js";
import { getCover } from "./store.js";

const covers = new Map();

/** The address of a song's cover picture, or null. Each cover is read from storage once. */
export function loadCover(song) {
  if (!song) return Promise.resolve(null);
  const key = `${song.id}|${song.cover}`;
  if (!covers.has(key)) {
    covers.set(
      key,
      (async () => {
        if (song.cover === "stored") {
          const blob = await getCover(song.id).catch(() => null);
          return blob ? URL.createObjectURL(blob) : null;
        }
        return song.cover ? `${import.meta.env.BASE_URL}${song.cover.replace(/^\//, "")}` : null;
      })(),
    );
  }
  return covers.get(key);
}

export function forgetCover(song) {
  const key = `${song.id}|${song.cover}`;
  covers.get(key)?.then((url) => url?.startsWith("blob:") && URL.revokeObjectURL(url));
  covers.delete(key);
}

const drawn = new Map();
/** A drawn cover for lock screens and the like, which need a picture even when the song has none. */
export function artworkFor(song) {
  if (!drawn.has(song.id))
    drawn.set(
      song.id,
      loadCover(song).then(async (url) => url ?? URL.createObjectURL(await drawCover(`${song.artist} ${song.album}`, 512))),
    );
  return drawn.get(song.id);
}

/** An artist's photo if the repository has one at public/artists/<slug>.webp. */
export const artistPhoto = (slug) => `${import.meta.env.BASE_URL}artists/${slug}.webp`;
