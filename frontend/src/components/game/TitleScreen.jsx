import { useEffect } from "react";
import { Trophy, Play } from "lucide-react";
import { TITLE_ART } from "@/game/levels";
import { DiffToggle, SoundToggle } from "./Controls";

export const TitleScreen = ({ onPlay, onScores, diff, setDiff, muted, toggleMute }) => {
  useEffect(() => {
    const k = (e) => e.code === "Enter" && onPlay();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onPlay]);

  return (
    <div data-testid="title-screen" className="relative min-h-full w-full overflow-hidden scanlines bg-slate-900">
      <img src={TITLE_ART} alt="" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/70 to-transparent" />
      <div className="relative z-10 min-h-full flex flex-col justify-center px-6 sm:px-12 lg:px-20 py-12 max-w-3xl">
        <div className="rise font-arcade text-[10px] text-sky-300 mb-6 tracking-widest">
          ARCADE 1998 · MONTESILVANO (PE)
        </div>
        <h1 data-testid="game-title" className="rise" style={{ animationDelay: "80ms" }}>
          <span className="title-logo block text-2xl sm:text-4xl lg:text-5xl">MONTESILVANO</span>
          <span className="title-logo-2 block text-5xl sm:text-7xl lg:text-8xl mt-2">BUGGY PRIX</span>
        </h1>
        <p className="rise font-plex text-sm sm:text-base text-slate-200 mt-6 max-w-md leading-relaxed" style={{ animationDelay: "160ms" }}>
          Nonna, Mamma e Papà sfrecciano coi passeggini tra mercato, Corso e Lungomare.
          <span className="block text-slate-400 text-xs mt-1">Race strollers through the streets of Montesilvano.</span>
        </p>
        <div className="rise flex flex-col gap-4 mt-10 w-full max-w-sm" style={{ animationDelay: "240ms" }}>
          <button data-testid="play-btn" onClick={onPlay} className="btn-arcade bg-yellow-400 text-black text-sm sm:text-base px-6 py-5 flex items-center justify-between">
            <span>GIOCA</span>
            <span className="font-plex text-xs flex items-center gap-2">Play <Play size={16} fill="black" /></span>
          </button>
          <button data-testid="highscores-btn" onClick={onScores} className="btn-arcade bg-sky-500 text-white text-xs sm:text-sm px-6 py-4 flex items-center justify-between">
            <span>CLASSIFICA</span>
            <span className="font-plex text-xs flex items-center gap-2">High scores <Trophy size={16} /></span>
          </button>
          <div className="flex items-center gap-3 mt-2">
            <DiffToggle diff={diff} setDiff={setDiff} />
            <SoundToggle muted={muted} toggleMute={toggleMute} />
          </div>
        </div>
        <div className="font-arcade text-[11px] text-yellow-300 mt-12 blink" data-testid="press-start">
          PREMI INVIO · PRESS ENTER
        </div>
      </div>
      <div className="absolute bottom-3 right-4 z-10 font-plex text-[10px] text-white/70">© 1998 ADRIATICO SOFT · CREDIT 01</div>
    </div>
  );
};
