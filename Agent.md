# Agent.md

Rules, map and progress for Melodyn, a personal music PWA. Read this first.

## Rules

- **No audio in the repository.** `audio/`, `*.mp3`, `*.m4a`, `*.flac`, `*.wav`, `*.ogg` stay in `.gitignore`. Only `src/data/songs.json` (metadata) is committed. Covers and artist photos only if free or owner-made (`public/covers/` is ignored on purpose).
- No accounts, payments, backend or API keys. Everything runs in the browser.
- `base` is `/melodyn/` for `build` and `preview`, `/` for `dev`.
- Commit and push after every change, conventional commits, no co-author.
- `noindex` stays on the page (personal app).
- Sample songs are generated in the browser (`src/lib/sample.js`), never shipped as files.

## Map

| Where | What |
|---|---|
| `src/lib/library.js` | Pure rules: ids, file-name parsing, merge, sort, group, search, shuffle, next and previous. Tested in `test/`. |
| `src/lib/store.js` | IndexedDB (`songs`, `audio`, `covers`) and the storage meter. |
| `src/lib/import.js` | Add songs: name rules plus tags from `music-metadata` (loaded only when adding). |
| `src/lib/sample.js` | Four original songs rendered with `OfflineAudioContext`, saved as WAV. |
| `src/lib/analyser.js` | Web Audio analyser for the bars. Attached once, only on demand. |
| `src/context/` | `LibraryContext` (songs, favorites, playlists, recents, add and remove), `PlayerContext` (audio element, queue, repeat, shuffle, restore), `UIContext` (panels, history step for the big player). |
| `src/hooks/` | `useMediaSession`, `useSleepTimer`, `useRoute` (hash routes). |
| `vite.config.js` | Writes `dist/sw.js` after the build (app shell cache). |
| `scripts/build-library.js` | `npm run library`: songs.json from `./audio`. |

## Progress

- **2026-12-23 (upgrade):** 3D turntable (`Disc.jsx`: slab, record, sheen, tonearm tied to progress, pointer and phone tilt), cover flow on Home, leaning cards, big-screen layout (sidebar, always-on player panel, volume, keyboard shortcuts), lyrics (`lyrics.js`: LRC parser, tags, `.lrc` import, paste; IndexedDB `lyrics` store, database version 2), up-next queue, artist photos picked on the phone (`photos.js`). Still front end only; listening rooms need a server and are not built.

- **2026-12-23:** built from the Melodyn documentation (phases 1 to 3 plus the sleep timer and storage meter from phase 4). Home, Library (songs, artists, albums, sort), Artist, Album, Search, Playlists, Favorites, big player with record, bars and mist, mini player, Media Session, sleep timer, import into IndexedDB, sample songs, offline service worker, install manifest and icons. Checked in headless Chrome (play, pause, next, seek, favorites, playlists, search, import, offline reload, restore, no sideways scroll at 320 to 1280, axe clean) and WebKit at iPhone sizes (layout and import only; that WebKit build cannot decode audio). `store.js` keeps raw bytes when a browser cannot store Blobs in IndexedDB. Not done: lyrics and listening rooms (they need a server). Not tested on a real Android phone.
- 2026-12-23: live audio bars now default off on touch screens (`pointer: coarse`) and on elsewhere. They route sound through Web Audio, which some phones pause when the screen locks. A choice made in Library is kept (`barsPicked` pref); an old saved "on" that was never picked counts as unpicked.
- 2026-12-23: new logo (record with a gradient M, `public/icons/logo*.svg`, favicon, PNG app icons, `Logo.jsx` with the record turning while playing; shown in the sidebar and at the top of Home on phones). Hosted songs: `public/music` is published; `npm run library` adds a `stream` address; the player uses a phone copy first, else streams. The service worker never precaches or caches `/music/` or range requests.
- 2026-12-23: cover by name. `npm run library` uses a picture named like the song (jpg, jpeg, png, webp, any case) from beside it or from `public/covers` as `cover`; an embedded cover (`--covers`) is only the fallback. The service worker skips audio files by extension (not the whole `music/` folder), so pictures there are cached for offline.
- 2026-12-23: Trending. `npm run trending` (scripts/build-trending.js) adds ten songs at a time from Apple's public charts or search to `src/data/trending.json` plus small covers in `public/trending`. They are `preview: true` songs: they play Apple's 30 second preview from its CDN (CORS allows it; the audio element has `crossOrigin="anonymous"` so the bars work), stay out of shuffle, library and artists (`trending` is separate from `songs` in LibraryContext, but `byId` knows them), and link to the full song in Apple Music. Home shows them in `Trending.jsx`.
- 2026-12-23: second trending batch: ten English songs from the worldwide chart (`npm run trending -- --chart global`). Songs removed by hand are listed in `src/data/trending-skip.json` so the script never adds them again.
- 2026-12-23: Instagram batches and Yo Yo Honey Singh. `--list <name>` reads hand-picked queries from `scripts/trending-lists.json` (reels-bollywood, reels-haryanvi-punjabi, reels-english; there is no official Instagram chart, so lists come from year-end roundups and well-known reel songs; a query with no match is skipped, and a wrong match goes in the skip file). `--artist <id> --label "Name"` adds an artist's songs through the Apple lookup (Honey Singh = 479406160; Apple lists 200, then it was trimmed to the 110 songs where he is credited in the full artist list, with remixes, mashups, reprises and repeat copies of the same song dropped; the removed ids are in `trending-skip.json` so a re-run does not bring them back). Trending now has 159 songs in six groups; each group shows 10 with a Show more button. Covers are shared per album (`public/trending/<sha1 of artwork path>.jpg`, 400x400).
- 2026-12-23: Song of the day (`songOfTheDay` in `lib/library.js`): a hash of the local date picks one song from the songs that play in full (hosted or on the phone; never the 30 second previews), so it is stable all day and needs no saved state. Card on Home with a Play button. Search also lists matching trending previews (up to 40) under "Trending previews".
- 2026-12-23: third Bollywood batch: ten more from the India chart (`npm run trending`), so Trending Bollywood has 20 and Trending has 169 songs.
- 2026-12-23: Arijit Singh (Apple artist id 484568188): `--artist 484568188 --label "Arijit Singh"` added 196, then `node scripts/trim-artist.js "Arijit Singh" "arijit singh"` (new) kept the 146 where he is credited, dropping remixes, mashups, lofi, slowed, instrumental and repeat copies, deleting unused covers and listing the removed ids in `trending-skip.json`. Run the trim after every `--artist` batch. Trending has 315 songs.
- 2026-12-23: Update bar (`components/UpdateBar.jsx`, `peekUpdate` in `lib/update.js`). A pill at the top of the app: a quiet look at the live sw.js 2.5 s after launch, whenever the app comes back to the front (at most every 10 minutes) and on the `melodyn:check-update` event; it shows only when the live build differs, with Update now (runs `checkForUpdate`, which installs and reloads) and a close button for the session. Not in dev.
- 2026-12-23: Opening (`components/Opening.jsx`, `lib/chime.js`). About three seconds on each app launch (once per `sessionStorage` session): a record lands, the M draws itself, 36 bars burst round it, the name rises. The sound is made in the browser with Web Audio (thump, four rising notes, G major chord, echo), no file. Phones block sound before the first touch, so when the AudioContext stays suspended it shows "Tap anywhere for sound" and plays on the first touch. Skip button and Escape close it. Not shown with reduced motion, nor when a song is already playing (no sound then). Library > Opening has two switches (`opening`, `openSound` in prefs) and "Play the opening" (fires the `melodyn:opening` event). three.js was left out on purpose: it would add about 150 KB and delay the first frame.
- 2026-12-23: font. Headings, the wordmark and synced lyrics now use Outfit (600, 700, 800) in place of Syne, which was too wide for song titles; body text stays Figtree. Set in `--font-display` (theme.css) and imported in main.jsx.
- 2026-12-23: update button. Library has a "This app" section with the build time and a Check for updates button (`src/lib/update.js`). The build writes one time into the app (`__BUILD__`) and into sw.js as the cache name; the button fetches `sw.js` with no cache, compares the two, and if they differ asks the service worker to update and reloads (`window.__melodynUpdating` lets `main.jsx` reload even while a song plays). In dev there is no service worker, so it says updates are not checked in that view.
