import { useEffect, useState } from "react";
import { useInstallPrompt } from "../../game/pwa";
import { Trophy, Play, Download } from "lucide-react";
import { TITLE_ART } from "@/game/levels";
import { DiffToggle, SoundToggle } from "./Controls";
import { BuggyLogo } from "./BuggyLogo";
import { audio } from "@/game/audio";

let introPlayed = false;

export const TitleScreen = ({ onPlay, onScores, diff, setDiff, muted, toggleMute }) => {
  const [spin, setSpin] = useState(false);
  const [canInstall, install] = useInstallPrompt();
  useEffect(() => {
    if (!introPlayed) { introPlayed = true; audio.play("intro"); }
  }, []);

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
          ARCADE · MONTESILVANO (PE)
        </div>
        <h1 data-testid="game-title" aria-label="MONTESILVANO BUGGY RACE">
          <span className="logo-drop block" style={{ animationDelay: "0.1s" }}>
            <span className="title-logo block text-2xl sm:text-4xl lg:text-5xl">MONTESILVANO</span>
          </span>
          <span className="logo-drop block origin-bottom" style={{ animationDelay: "0.3s" }}><BuggyLogo spin={spin} /></span>
          <span className="logo-drop block origin-bottom" style={{ animationDelay: "0.5s" }}>
            <span className="title-logo-race block text-5xl sm:text-7xl lg:text-8xl pr-4">RACE</span>
          </span>
        </h1>
        <div className="rise flex flex-col gap-4 mt-10 w-full max-w-sm" style={{ animationDelay: "240ms" }}>
          <button data-testid="play-btn" onClick={onPlay} onPointerEnter={() => setSpin(true)} onPointerLeave={() => setSpin(false)} onPointerDown={() => setSpin(true)} onFocus={() => setSpin(true)} onBlur={() => setSpin(false)} className="btn-arcade bg-yellow-400 text-black text-sm sm:text-base px-6 py-5 flex items-center justify-between">
            <span>GIOCA</span>
            <span className="font-plex text-xs flex items-center gap-2">Play <Play size={16} fill="black" /></span>
          </button>
          <button data-testid="highscores-btn" onClick={onScores} className="btn-arcade bg-sky-500 text-white text-xs sm:text-sm px-6 py-4 flex items-center justify-between">
            <span>CLASSIFICA</span>
            <span className="font-plex text-xs flex items-center gap-2">High scores <Trophy size={16} /></span>
          </button>
          {canInstall && (
            <button data-testid="install-btn" onClick={install} className="btn-arcade bg-emerald-400 text-black text-xs sm:text-sm px-6 py-4 flex items-center justify-between">
              <span>INSTALLA IL GIOCO</span>
              <span className="font-plex text-xs flex items-center gap-2">Install <Download size={16} /></span>
            </button>
          )}
          <div className="flex items-center gap-3 mt-2">
            <DiffToggle diff={diff} setDiff={setDiff} />
            <SoundToggle muted={muted} toggleMute={toggleMute} />
          </div>
        </div>
        <div className="font-arcade text-[11px] text-yellow-300 mt-12 blink" data-testid="press-start">
          PREMI INVIO · PRESS ENTER
        </div>
      </div>
      <div className="absolute bottom-3 left-6 sm:left-12 lg:left-20 z-10 font-plex text-[11px] text-slate-200/90 tracking-wide" data-testid="title-credits">
        created by Andrea e Serena Masci
      </div>
      <div className="hidden sm:block absolute bottom-3 right-4 z-10 font-plex text-[10px] text-white/70">ADRIATICO SOFT · CREDIT 01</div>
    </div>
  );
};
