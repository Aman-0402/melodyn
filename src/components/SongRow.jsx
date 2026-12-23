import { Heart, MoreVertical } from "lucide-react";
import { useLibrary } from "../context/LibraryContext.jsx";
import { usePlayer } from "../context/PlayerContext.jsx";
import { useUI } from "../context/UIContext.jsx";
import { formatTime } from "../lib/library.js";
import { CoverArt } from "./CoverArt.jsx";
import { Equalizer } from "./Bars.jsx";

/** One song in a list: tap to play the list from here, heart to favourite, dots for more. */
export function SongRow({ song, onPlay, showArtist = true, trailing }) {
  const { isFavorite, toggleFavorite } = useLibrary();
  const { current, playing } = usePlayer();
  const { openMenu } = useUI();
  const active = current?.id === song.id;
  const fav = isFavorite(song.id);
  return (
    <li className={`row ${active ? "active" : ""} ${song.available ? "" : "missing"}`}>
      <button type="button" className="row-main" onClick={() => onPlay(song)} aria-label={`Play ${song.title} by ${song.artist}`}>
        <span className="thumb">
          <CoverArt song={song} />
          {active && <Equalizer playing={playing} />}
        </span>
        <span className="row-text">
          <strong>{song.title}</strong>
          <small>{song.available ? (showArtist ? song.artist : song.album) : "Not on this phone yet"}</small>
        </span>
        <span className="row-time">{song.preview ? "Preview" : song.duration ? formatTime(song.duration) : ""}</span>
      </button>
      {trailing}
      <button type="button" className={`icon heart ${fav ? "on" : ""}`} onClick={() => toggleFavorite(song.id)} aria-pressed={fav} aria-label={fav ? `Remove ${song.title} from favorites` : `Add ${song.title} to favorites`}>
        <Heart size={20} fill={fav ? "currentColor" : "none"} aria-hidden />
      </button>
      <button type="button" className="icon" onClick={() => openMenu(song)} aria-label={`More for ${song.title}`}>
        <MoreVertical size={20} aria-hidden />
      </button>
    </li>
  );
}

export function SongList({ songs, onPlay, showArtist = true }) {
  return (
    <ul className="list">
      {songs.map((s) => (
        <SongRow key={s.id} song={s} onPlay={onPlay} showArtist={showArtist} />
      ))}
    </ul>
  );
}
