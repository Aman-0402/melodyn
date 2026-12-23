import { useEffect, useState } from "react";
import { artistPhoto, loadCover } from "../lib/art.js";
import { hueOf, initials } from "../lib/library.js";
import { loadPhoto, onPhotoChange } from "../lib/photos.js";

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

/** A round artist photo: the one picked on this phone, else public/artists/<slug>.webp, else the cover of one of their songs. */
export function ArtistPhoto({ artist, className = "" }) {
  const [own, setOwn] = useState(null);
  const [file, setFile] = useState(() => __ARTIST_PHOTOS__.includes(artist.slug));
  useEffect(() => {
    let on = true;
    setFile(__ARTIST_PHOTOS__.includes(artist.slug));
    const read = () => loadPhoto(artist.slug).then((u) => on && setOwn(u));
    read();
    const off = onPhotoChange((slug) => slug === artist.slug && read());
    return () => {
      on = false;
      off();
    };
  }, [artist.slug]);
  if (own) return <img className={`cover ${className}`} src={own} alt="" draggable="false" />;
  if (file) return <img className={`cover ${className}`} src={artistPhoto(artist.slug)} alt="" draggable="false" onError={() => setFile(false)} />;
  return <CoverArt song={artist.songs[0]} name={artist.name} className={className} />;
}
