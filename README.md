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
2. **Songs on the site (stream from the internet):** put your own songs in `public/music`, named `Artist - Title.mp3`, run `npm run library`, then commit and push. The list gets a `stream` address for each song, and every device that opens the site can play them with no files added. Songs that are also added on a phone play from the phone first, so they work offline.

   **Trending (30 second previews):** `npm run trending` adds the next 10 songs of Apple's India Bollywood chart to `src/data/trending.json` (add `-- --chart global` for English songs, or `-- --search "Arijit Singh"` for any name). Each gets its cover (saved in `public/trending`), artists, album and Apple's own 30 second preview, which streams from Apple. No song file is downloaded or hosted. They show on Home under "Trending", and each song's menu links to the full song in Apple Music. Two more modes: `-- --list reels-bollywood` adds a hand-picked list from `scripts/trending-lists.json` (reel songs, found by name), and `-- --artist <appleArtistId> --label "Name"` adds everything Apple lists for one artist (up to 200). After an artist batch, run `node scripts/trim-artist.js "Name" "name in the credits"` to keep only songs that artist is credited on (no remixes or repeat copies). Run it again for the next 10, then commit and push. Home also has a **Song of the day**: one full song picked from your own songs, the same all day and new tomorrow. Search shows matching previews too.

   **Albums:** songs whose files have no album tag get theirs from `public/music/albums.json` (`"Artist - Title": "Album name"`).

   **Covers:** put a picture named exactly like the song beside it (`Banjaare - Bairan.jpg`, `.png` or `.webp`, any capital letters) and run `npm run library`. It becomes that song's cover everywhere. A song with no picture gets a drawn cover.

   Limits: GitHub Pages sites are public and about 1 GB at most, and one file may not pass 100 MB. Anyone with the link can download what is in `public/music`, so only put in music you made or have the right to share. Hosted songs need a connection (they are not cached for offline).

3. **Private list only:** `npm run library -- "D:/My Music"` lists songs from another folder without publishing them. Add the files on each phone with **Add songs**. The `audio/` folder is git-ignored, and so is every audio file outside `public/music`.

> Use songs you made, bought, or that are free or royalty-free. Do not add music you have no right to copy.

**Updates:** Library has a **Check for updates** button that compares this app with the live one and reloads into the new version if there is one.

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

**Opening:** each time the app starts, an animated logo plays for about three seconds with a short chime made in the browser. Skip it with the button or Escape; turn the animation or the sound off in Library under "Opening".
