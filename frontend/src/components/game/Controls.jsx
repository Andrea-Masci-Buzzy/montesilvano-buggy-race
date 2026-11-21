import { Volume2, VolumeX } from "lucide-react";
import { DIFF } from "@/game/levels";

export const DiffToggle = ({ diff, setDiff }) => (
  <div data-testid="difficulty-toggle" className="inline-flex border-[3px] border-black shadow-[4px_4px_0_#000]">
    {Object.entries(DIFF).map(([k, d]) => (
      <button
        key={k}
        data-testid={`difficulty-${k}-btn`}
        onClick={() => setDiff(k)}
        className={`font-arcade text-[10px] sm:text-xs px-3 sm:px-4 py-3 transition-colors duration-150 ${diff === k ? (k === "facile" ? "bg-emerald-400 text-black" : "bg-red-500 text-white") : "bg-slate-800 text-slate-400 hover:text-white"}`}
      >
        {d.label}
        <span className="block font-plex text-[10px] mt-1 opacity-80">{d.en}</span>
      </button>
    ))}
  </div>
);

export const SoundToggle = ({ muted, toggleMute, className = "" }) => (
  <button
    data-testid="sound-toggle-btn"
    onClick={toggleMute}
    className={`btn-arcade bg-slate-800 text-white p-3 ${className}`}
    aria-label={muted ? "Attiva audio" : "Disattiva audio"}
  >
    {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
  </button>
);
