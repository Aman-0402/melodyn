// Checking for a new version of the app itself. The build writes its own time into the app (__BUILD__) and into
// sw.js as the cache name, so the two can be compared without asking anyone.
export const builtAt = typeof __BUILD__ === "number" ? new Date(__BUILD__) : null;
const mine = typeof __BUILD__ === "number" ? __BUILD__.toString(36) : null;

/** Only looks: asks the live sw.js which build it is. "newer", "latest" or "unknown". Changes nothing, reloads nothing. */
export async function peekUpdate() {
  if (!mine || navigator.onLine === false) return "unknown";
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}sw.js?peek=${Date.now()}`, { cache: "no-store" });
    const live = res.ok ? /melodyn-([a-z0-9]+)/.exec(await res.text())?.[1] : null;
    if (!live) return "unknown";
    return live === mine ? "latest" : "newer";
  } catch {
    return "unknown";
  }
}

/**
 * Looks for a newer version. Resolves with "latest", "updating" (the page reloads by itself in a moment),
 * "offline", "unsupported" or "failed".
 */
export async function checkForUpdate() {
  if (!mine || !("serviceWorker" in navigator)) return "unsupported";
  if (navigator.onLine === false) return "offline";
  try {
    const url = `${import.meta.env.BASE_URL}sw.js`;
    const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register(url));
    // The browser's own check ignores what the old worker has cached, so it sees the newest sw.js.
    window.__melodynUpdating = true;
    await reg.update();
    if (reg.installing || reg.waiting) {
      setTimeout(() => location.reload(), 12000); // if the switch never announces itself
      return "updating";
    }
    window.__melodynUpdating = false;
    // Nothing new to install. Compare with the live sw.js too, in case this worker was the one answering.
    const res = await fetch(`${url}?check=${Date.now()}`, { cache: "no-store" });
    const live = res.ok ? /melodyn-([a-z0-9]+)/.exec(await res.text())?.[1] : null;
    if (!live) return "failed";
    if (live === mine) return "latest";
    window.__melodynUpdating = true;
    setTimeout(() => location.reload(), 3000);
    return "updating";
  } catch {
    return "failed";
  }
}
