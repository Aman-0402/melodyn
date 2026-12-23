import { useEffect, useState } from "react";
import { artistPhoto, loadCover } from "../lib/art.js";
import { hueOf, initials } from "../lib/library.js";

/** A song's cover picture, or a drawn stand-in with the same colours every time. */
export function CoverArt({ song, name, className = "" }) {
  const [url, setUrl] = useState(null);
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    let on = true;
    setBroken(false);
    setUrl(null);
    loadCover(song).then((u) => on && setUrl(u));
    return () => {
      on = false;
    };
  }, [song?.id, song?.cover]);
  if (url && !broken) return <img className={`cover ${className}`} src={url} alt="" draggable="false" onError={() => setBroken(true)} />;
  const label = song ? song.title : name;
  return (
    <div className={`cover fallback ${className}`} style={{ "--h": hueOf(song ? `${song.artist} ${song.album}` : name) }} aria-hidden>
      <span>{initials(label)}</span>
    </div>
  );
}

/** A round artist photo: the one in public/artists if there is one, else the cover of one of their songs. */
export function ArtistPhoto({ artist, className = "" }) {
  const [photo, setPhoto] = useState(() => __ARTIST_PHOTOS__.includes(artist.slug));
  useEffect(() => setPhoto(__ARTIST_PHOTOS__.includes(artist.slug)), [artist.slug]);
  if (photo)
    return <img className={`cover ${className}`} src={artistPhoto(artist.slug)} alt="" draggable="false" onError={() => setPhoto(false)} />;
  return <CoverArt song={artist.songs[0]} name={artist.name} className={className} />;
}
