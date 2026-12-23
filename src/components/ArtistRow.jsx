import { go } from "../hooks/useRoute.js";
import { tilt } from "../lib/tilt.js";
import { ArtistPhoto } from "./CoverArt.jsx";

/** A row of round artist photos that scrolls sideways. */
export function ArtistRow({ artists }) {
  if (!artists.length) return null;
  return (
    <ul className="artist-row">
      {artists.map((a) => (
        <li key={a.slug}>
          <button type="button" className="lean" {...tilt} onClick={() => go("artist", a.slug)} aria-label={`${a.name}, ${a.count} ${a.count === 1 ? "song" : "songs"}`}>
            <ArtistPhoto artist={a} className="round" />
            <span>{a.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
