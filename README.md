# Melodyn

Music streaming website. A personal music player that plays **your own songs** on your phone. It installs from Chrome on Android like an app, keeps working offline and shows the cover, title and buttons on the lock screen.

**Live:** https://aman-0402.github.io/melodyn/

Melodyn is for one person. There are no accounts, no payments, no ads and no outside music service. No song is stored in this repository or served from GitHub Pages: songs are added from the phone itself and kept on the phone.

## What it does

- **Player:** play, pause, next, previous, seek, shuffle, and repeat off, all or one.
- **Playlists and Favorites:** make playlists, add songs from any song's ⋮ menu, tap the heart for Favorites.
- **Artists and albums:** built from the artist and album of each song. A row of round artist photos on Home, an artist page with their songs, and albums as sections.
- **Search:** find a song, artist or album as you type. Works offline.
- **Now playing:** a 3D turntable. The record turns with the cover as its label, the tonearm sets down when a song plays and creeps toward the middle as it goes, and the whole thing leans toward your pointer (or tilts a little with the phone). Bars move with the music, and a colour mist follows the cover.
- **Lyrics:** words with times (`[00:12.50] ...`) light up line by line as the song plays and scroll by themselves; tap a line to jump there. Plain words scroll like text. Add them by pasting, by a `.lrc` file named like the song (pick it together with the songs in **Add songs**), or they are read from the song's own tags.
- **Up next:** see the queue, tap to jump, take songs out.
- **Big screens:** pages on the left, the player always on the right with a volume slider, and keys: Space play or pause, ← → seek 5 s, Shift with ← → previous or next, ↑ ↓ volume, M mute, S shuffle, R repeat, / search.
- **Cover flow:** on Home, flip through your covers in 3D. Artist and album cards lean toward the pointer.
- **Artist photos:** open an artist and tap the camera to pick a photo from your phone. It is kept on the phone only.
- **Background play:** title, artist, cover and the play, pause, next, previous and seek buttons appear on the Android lock screen and notification shade (Media Session).
- **Remembers:** the last song and where it stopped, volume, shuffle, repeat, favorites and playlists.
- **Offline:** an installed app opens with no network, and added songs are already on the phone. The Library screen shows how much room they use.
- **Sleep timer:** stops the music after 10, 20 or 30 minutes, an hour, or at the end of the song, with a slow fade.
- **Try it without songs:** the empty screen has a **Try sample songs** button. It makes four short original pieces inside the browser (nothing is downloaded) so you can see the player work.

## Adding your songs

Name each file `Artist - Title.mp3` (m4a, flac, wav and ogg work too). Then either:

1. **On the phone:** open Melodyn, tap **Add songs** and pick the files. They are copied into the app's own storage (IndexedDB) and stay there. The artist and title come from the file name; the album, cover and length come from the tags inside the file.
2. **From a computer, to give songs a proper list:** put the files in a folder called `audio` next to this project and run `npm run library`. It writes `src/data/songs.json` (id, title, artist, album, file, cover, duration). Songs in that list show up on every device with the app, and become playable on a phone once its file has been added there with **Add songs**.

`audio/` and every `*.mp3`, `*.m4a`, `*.flac`, `*.wav` and `*.ogg` file are in `.gitignore`. Only the list is committed. Back up your audio folder yourself.

> Use songs you made, bought, or that are free or royalty-free. Do not add music you have no right to copy.

## Install on Android

Open the live link in Chrome, then menu ⋮ → **Add to Home screen** (or **Install app**). It opens full screen without the browser bar.

## Run it yourself

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # checks the pure logic: ids, sorting, search, shuffle, next and previous rules
npm run build      # builds into dist/ with base /melodyn/
npm run library    # rebuilds src/data/songs.json from ./audio
```

Publishing is automatic: every push to `main` runs `.github/workflows/pages.yml` (install, test, build, deploy). In the repository settings, **Pages → Source** must be **GitHub Actions**.

## Built with

React 19, Vite, Framer Motion, CSS variables (dark theme, the accent follows the song), the Web Audio `AnalyserNode` for the bars, the Media Session API, a web app manifest and a service worker, IndexedDB and localStorage. No backend and no API keys.

```
public/            manifest, icons, optional artist photos (artists/<artist-slug>.webp)
src/components/    player, song rows, disc, bars, sheets, navigation
src/context/       player, library and panel state
src/hooks/         media session, sleep timer, routing
src/lib/           file-name rules, storage, import, colours, sample songs
src/screens/       Home, Library, Artist, Album, Search, Playlists
src/data/songs.json
scripts/build-library.js
```

## Known limits

- **Not tested on a real phone yet.** It was checked in desktop Chrome (playing, seeking, playlists, importing, offline reload) and in WebKit at iPhone sizes (layout and importing only: the WebKit build used for testing cannot decode audio). Lock screen controls and background play depend on the Android version and battery settings.
- **The bars use Web Audio**, which on some phones can pause playback when the screen is off. If that happens, turn off **Bars that follow the music** in Library.
- **Songs live in the browser's storage.** Clearing site data deletes them. The app asks the browser to keep the data, but a phone that is very low on space may still free it.
- **Not built:** synced lyrics and listening rooms. Both need a server, and Melodyn has none.
- An artist photo is the one you pick in the app, else `public/artists/<artist-slug>.webp` if the repository has one (slug = lowercase artist name with dashes), else the cover of one of their songs.
