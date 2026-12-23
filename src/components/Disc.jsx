import { CoverArt } from "./CoverArt.jsx";

/** A record: grooves, the cover as its label, a hole in the middle. It turns while music plays and stops where it is. */
export function Disc({ song, playing, className = "" }) {
  return (
    <div className={`disc ${playing ? "spin" : ""} ${className}`} aria-hidden>
      <div className="vinyl">
        <div className="label">
          <CoverArt song={song} />
        </div>
        <i className="hole" />
      </div>
    </div>
  );
}
