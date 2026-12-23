import { Volume1, Volume2, VolumeX } from "lucide-react";
import { usePlayer } from "../context/PlayerContext.jsx";

export function Volume() {
  const { volume, setVolume, toggleMute } = usePlayer();
  const Icon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  return (
    <div className="volume">
      <button type="button" className="icon" onClick={toggleMute} aria-label={volume === 0 ? "Unmute" : "Mute"}>
        <Icon size={20} aria-hidden />
      </button>
      <input type="range" min="0" max="1" step="0.01" value={volume} onChange={(e) => setVolume(Number(e.target.value))} style={{ "--fill": `${volume * 100}%` }} aria-label="Volume" />
    </div>
  );
}
