// Artist photos chosen on this phone. Kept in the same storage as the songs, and shared by every screen that shows one.
import { getArtistPhoto, saveArtistPhoto } from "./store.js";

const urls = new Map();
const listeners = new Set();

/** The address of the photo the owner picked for an artist, or null. */
export function loadPhoto(slug) {
  if (!urls.has(slug)) {
    urls.set(
      slug,
      getArtistPhoto(slug)
        .then((blob) => (blob ? URL.createObjectURL(blob) : null))
        .catch(() => null),
    );
  }
  return urls.get(slug);
}

/** Keeps a new photo (or removes it with null) and tells every screen showing that artist. */
export async function setPhoto(slug, blob) {
  await saveArtistPhoto(slug, blob);
  urls.get(slug)?.then((u) => u && URL.revokeObjectURL(u));
  urls.delete(slug);
  listeners.forEach((fn) => fn(slug));
}

export function onPhotoChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** A photo made square and small, so it loads fast and uses little room. */
export async function shrinkPhoto(file, size = 480) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas.getContext("2d").drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close?.();
  return new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
}
