// What the app remembers between visits: favourites, playlists, the last song and its place, volume and options.
const KEY = "melodyn:v1";

export function readPrefs() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

export function writePrefs(patch) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readPrefs(), ...patch }));
  } catch {
    // Storage full or blocked: the app still works, it just forgets next time.
  }
}
