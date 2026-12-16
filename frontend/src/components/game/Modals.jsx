import { MiniLogo } from "./BuggyLogo";
import { useState } from "react";
import { RotateCcw, Home, ChevronsRight, Save, Trophy } from "lucide-react";
import { addScore, qualifies } from "@/game/scores";
import { ScoresTable } from "./ScoresScreen";

const Row = ({ k, v, testid }) => (
  <div className="flex justify-between font-arcade text-[10px] sm:text-xs py-1.5 border-b border-slate-700">
    <span className="text-slate-300">{k}</span>
    <span data-testid={testid} className="text-white">{v}</span>
  </div>
);

export const EndModal = ({ result, level, diff, isLast, onRetry, onNext, onExit }) => {
  const canSave = qualifies(level.id, result.score);
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(null);
  const save = () => {
    const entry = { name: (name || "???").toUpperCase().padEnd(3, "-").slice(0, 3), score: result.score, difficulty: diff };
    const list = addScore(level.id, entry);
    setSaved(list.find((s) => s.score === entry.score && s.name === entry.name)?.date || "x");
  };
  const title = result.win ? "ARRIVO!" : result.reason === "time" ? "TEMPO SCADUTO" : "GAME OVER";
  const sub = result.win ? `Sei arrivato a ${level.finish} · You made it to the ${level.finishEn}!` : result.reason === "time" ? "Time up! Prendi gli arrosticini per più tempo." : level.id === "vestina" ? "No hearts left! Occhio alle bancarelle." : "No hearts left! Occhio alle macchine.";
  return (
    <div data-testid="end-modal" className="absolute inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="arcade-panel rise w-full max-w-md p-5 sm:p-7 my-auto" style={{ borderColor: result.win ? "#4ade80" : "#ef4444" }}>
        <MiniLogo testid="end-logo" className="mb-4" />
        <h2 data-testid="end-title" className={`title-logo text-xl sm:text-3xl ${result.win ? "" : "!text-red-400"}`}>{title}</h2>
        <p className="font-plex text-xs sm:text-sm text-slate-300 mt-3">{sub}</p>
        <div className="mt-5">
          <Row k="PERCORSO" v={String(result.base).padStart(6, "0")} />
          {result.win && <Row k={`TEMPO +${Math.floor(result.timeLeft)}s`} v={`+${result.timeBonus}`} />}
          {result.win && <Row k={`CUORI x${result.lives}`} v={`+${result.lifeBonus}`} />}
          <Row k="DIFFICOLTÀ" v={`x${result.mult}`} />
          <div className="flex justify-between font-arcade text-sm sm:text-base pt-3">
            <span className="text-yellow-300">TOTALE</span>
            <span data-testid="end-total-score" className="text-yellow-300">{String(result.score).padStart(6, "0")}</span>
          </div>
        </div>
        {canSave && !saved && (
          <div className="mt-5 bg-black/40 border-2 border-yellow-400 p-3">
            <div className="font-arcade text-[9px] text-yellow-300 mb-2 flex items-center gap-2"><Trophy size={14} /> NUOVO RECORD! · INSERISCI SIGLA</div>
            <div className="flex gap-2">
              <input
                data-testid="highscore-name-input"
                value={name}
                maxLength={3}
                autoFocus
                onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") save(); }}
                onChange={(e) => setName(e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase())}
                placeholder="AAA"
                className="flex-1 min-w-0 bg-slate-900 border-2 border-black text-white font-arcade text-lg tracking-[0.4em] px-3 py-2 uppercase outline-none focus:border-yellow-300"
              />
              <button data-testid="highscore-save-btn" onClick={save} className="btn-arcade bg-yellow-400 text-black text-[10px] px-3 flex items-center gap-1">
                <Save size={14} /> SALVA
              </button>
            </div>
          </div>
        )}
        {saved && (
          <div className="mt-5" data-testid="highscore-saved">
            <div className="font-arcade text-[9px] text-emerald-400 mb-2">SALVATO! · SAVED</div>
            <ScoresTable levelId={level.id} highlight={saved} />
          </div>
        )}
        <div className="flex flex-col gap-3 mt-6">
          {result.win && !isLast && (
            <button data-testid="next-level-btn" onClick={onNext} className="btn-arcade bg-emerald-400 text-black text-[10px] sm:text-xs py-4 flex items-center justify-center gap-2">
              PROSSIMO LIVELLO <ChevronsRight size={16} />
            </button>
          )}
          <div className="grid grid-cols-2 gap-3">
            <button data-testid="retry-btn" onClick={onRetry} className="btn-arcade bg-yellow-400 text-black text-[10px] py-4 flex items-center justify-center gap-2">
              <RotateCcw size={14} /> RIPROVA
            </button>
            <button data-testid="end-menu-btn" onClick={onExit} className="btn-arcade bg-slate-700 text-white text-[10px] py-4 flex items-center justify-center gap-2">
              <Home size={14} /> MENU
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const PauseModal = ({ onResume, onRetry, onExit, sound }) => (
  <div data-testid="pause-modal" className="absolute inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="arcade-panel rise w-full max-w-xs p-6 flex flex-col gap-4">
      <h2 className="title-logo text-2xl text-center">PAUSA</h2>
      <p className="font-plex text-xs text-slate-400 text-center -mt-2">Paused</p>
      <button data-testid="resume-btn" onClick={onResume} className="btn-arcade bg-emerald-400 text-black text-xs py-4">RIPRENDI</button>
      <button data-testid="restart-btn" onClick={onRetry} className="btn-arcade bg-yellow-400 text-black text-xs py-4">RICOMINCIA</button>
      <button data-testid="quit-btn" onClick={onExit} className="btn-arcade bg-slate-700 text-white text-xs py-4">ESCI AL MENU</button>
      <div className="flex justify-center">{sound}</div>
    </div>
  </div>
);
