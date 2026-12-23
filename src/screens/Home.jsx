import { Heart, Play, Shuffle } from "lucide-react";
import { Empty } from "../components/AddSongs.jsx";
import { CoverArt } from "../components/CoverArt.jsx";
import { tilt } from "../lib/tilt.js";
import { ArtistRow } from "../components/ArtistRow.jsx";
import { CoverFlow } from "../components/CoverFlow.jsx";
import { Logo } from "../components/Logo.jsx";
import { SongList } from "../components/SongRow.jsx";
import { useLibrary } from "../context/LibraryContext.jsx";
import { usePlayer } from "../context/PlayerContext.jsx";
import { go } from "../hooks/useRoute.js";
import { groupSongs, songOfTheDay, sortSongs } from "../lib/library.js";

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Late night" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : h < 21 ? "Good evening" : "Good night";
}

export function Home() {
  const { songs, ready, recents, byId, favorites } = useLibrary();
  const { playList } = usePlayer();
  if (!ready) return <div className="page" />;
  const here = songs.filter((s) => s.available);
  if (!songs.length)
    return (
      <div className="page">
        <div className="brand-line">
          <Logo size={32} />
        <span>Melodyn</span>
      </div>
        <h1 className="hello">{greeting()}</h1>
        <Empty title="Your music lives here">
          Melodyn plays songs you already own. Pick audio files from this phone and they stay inside the app, even offline. You can also try four sample songs made right here in the browser.
        </Empty>
      </div>
    );
  const pick = songOfTheDay(here);
  const artists = groupSongs(songs, "artist");
  const albums = groupSongs(here, "album");
  const minutes = Math.round(here.reduce((t, s) => t + (s.duration || 0), 0) / 60);
  const tally = `${here.length} ${here.length === 1 ? "song" : "songs"} · ${artists.length} ${artists.length === 1 ? "artist" : "artists"} · ${minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes} min`} of music`;
  const recent = recents.map(byId).filter((s) => s?.available).slice(0, 6);
  const all = sortSongs(here, "title");
  // Recently played first, then the rest, for the cover flow.
  const flow = [...recent, ...all.filter((s) => !recent.some((r) => r.id === s.id))].slice(0, 14);
  return (
    <div className="page">
      <div className="brand-line">
        <Logo size={32} />
        <span>Melodyn</span>
      </div>
      <h1 className="hello">{greeting()}</h1>
      <p className="tally">{tally}</p>
      <div className="quick">
        <button type="button" className="btn primary" onClick={() => playList(all.map((s) => s.id), null, { shuffle: true })} disabled={!here.length}>
          <Shuffle size={20} aria-hidden /> Shuffle all
        </button>
        <button type="button" className="btn" onClick={() => go("playlist", "favorites")}>
          <Heart size={20} aria-hidden /> Favorites <small>{favorites.length}</small>
        </button>
      </div>

      {pick && (
        <section className="daily" aria-labelledby="h-daily">
          <span className="daily-cover">
            <CoverArt song={pick} />
          </span>
          <div className="daily-text">
            <h2 id="h-daily">Song of the day</h2>
            <strong>{pick.title}</strong>
            <small>{pick.artist}</small>
          </div>
          <button type="button" className="btn primary" onClick={() => playList([pick.id], pick.id)} aria-label={`Play ${pick.title} by ${pick.artist}`}>
            <Play size={20} fill="currentColor" aria-hidden /> Play
          </button>
        </section>
      )}

      <section aria-labelledby="h-artists">
        <h2 id="h-artists">Artists</h2>
        <ArtistRow artists={artists} />
      </section>

      {albums.length > 1 && (
        <section aria-labelledby="h-albums">
          <h2 id="h-albums">Albums</h2>
          <ul className="album-row">
            {albums.map((a) => (
              <li key={a.slug}>
                <button type="button" className="lean" {...tilt} onClick={() => go("album", a.slug)}>
                  <CoverArt song={a.songs[0]} />
                  <strong>{a.name}</strong>
                  <small>{a.songs[0].artist}</small>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {flow.length > 1 && (
        <section aria-labelledby="h-flow">
          <h2 id="h-flow">{recent.length ? "Jump back in" : "Flip through"}</h2>
          <CoverFlow songs={flow} onPlay={(s) => playList(flow.map((r) => r.id), s.id)} />
        </section>
      )}

      {recent.length > 0 && (
        <section aria-labelledby="h-recent">
          <h2 id="h-recent">Recently played</h2>
          <SongList songs={recent} onPlay={(s) => playList(recent.map((r) => r.id), s.id)} />
        </section>
      )}

      <section aria-labelledby="h-all">
        <h2 id="h-all">All songs</h2>
        <SongList songs={all.slice(0, 8)} onPlay={(s) => playList(all.map((r) => r.id), s.id)} />
        {all.length > 8 && (
          <button type="button" className="btn wide" onClick={() => go("library")}>
            See all {songs.length} songs
          </button>
        )}
      </section>
    </div>
  );
}
