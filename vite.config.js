import { existsSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/** Writes dist/sw.js after the build: it lists every built file so the app opens with no network. */
function serviceWorker() {
  let outDir = "dist";
  let base = "/";
  return {
    name: "melodyn-sw",
    apply: "build",
    configResolved(config) {
      outDir = config.build.outDir;
      base = config.base;
    },
    closeBundle() {
      const files = [];
      const walk = (dir) => {
        for (const name of readdirSync(dir)) {
          const path = join(dir, name);
          if (statSync(path).isDirectory()) walk(path);
          else if (name !== "sw.js" && !/^music[\\/].*\.(mp3|m4a|aac|flac|wav|ogg|oga|opus)$/i.test(relative(outDir, path))) files.push(relative(outDir, path).replaceAll("\\", "/"));
        }
      };
      walk(outDir);
      const version = BUILD.toString(36);
      const urls = [base, ...files.map((f) => base + f)];
      writeFileSync(
        join(outDir, "sw.js"),
        `const CACHE = "melodyn-${version}";
const SHELL = ${JSON.stringify(urls)};
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  // Songs stream straight from the network: they are big, and audio asks for byte ranges the cache cannot hold.
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin || req.headers.has("range") || new URL(req.url).pathname.endsWith("/sw.js") || /\\.(mp3|m4a|aac|flac|wav|ogg|oga|opus)$/i.test(new URL(req.url).pathname)) return;
  // Pages: the cached app shell (the app has one page). Files: cache first, then the network.
  const key = req.mode === "navigate" ? ${JSON.stringify(base)} : req;
  e.respondWith(
    caches.match(key, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(${JSON.stringify(base)}))),
  );
});
`,
      );
    },
  };
}

// Artist photos found in public/artists (artist-slug.webp). Only these are requested, so no 404s for the rest.
const photos = existsSync("public/artists") ? readdirSync("public/artists").filter((f) => f.endsWith(".webp")).map((f) => f.replace(/\.webp$/, "")) : [];

const BUILD = Date.now();

export default defineConfig(({ command, isPreview }) => ({
  base: command === "build" || isPreview ? "/melodyn/" : "/",
  define: { __ARTIST_PHOTOS__: JSON.stringify(photos), __BUILD__: BUILD },
  plugins: [react(), serviceWorker()],
  build: { target: "es2022", chunkSizeWarningLimit: 700 },
}));
