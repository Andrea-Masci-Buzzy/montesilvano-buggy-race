import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { LEVELS } from "@/game/levels";
import { getScores } from "@/game/scores";

export const ScoresTable = ({ levelId, highlight }) => {
  const list = getScores(levelId);
  return (
    <div data-testid={`scores-table-${levelId}`} className="font-arcade text-[10px] sm:text-xs">
      {list.length === 0 && <div className="text-slate-400 py-6 text-center">NESSUN RECORD · NO SCORES YET</div>}
      {list.map((s, i) => (
        <div key={s.date + i} className={`flex items-center gap-3 py-2 border-b border-slate-700 ${highlight === s.date ? "text-yellow-300 blink-fast" : "text-white"}`}>
          <span className="w-8 text-slate-400">{i + 1}.</span>
          <span className="w-14">{s.name}</span>
          <span className="flex-1 text-right">{String(s.score).padStart(6, "0")}</span>
          <span className={`w-16 text-right text-[8px] ${s.difficulty === "difficile" ? "text-red-400" : "text-emerald-400"}`}>{s.difficulty === "difficile" ? "DIFF." : "FAC."}</span>
        </div>
      ))}
    </div>
  );
};

export const ScoresScreen = ({ onBack }) => {
  const [lv, setLv] = useState(LEVELS[0].id);
  return (
    <div data-testid="scores-screen" className="relative min-h-full w-full scanlines bg-slate-950 overflow-y-auto">
      <div className="relative z-10 max-w-2xl mx-auto px-5 sm:px-8 py-10">
        <div className="flex items-center gap-4 mb-8">
          <button data-testid="scores-back-btn" onClick={onBack} className="btn-arcade bg-white text-black p-3" aria-label="Indietro">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h2 className="title-logo text-lg sm:text-2xl">CLASSIFICA</h2>
            <p className="font-plex text-xs text-slate-400 mt-1">High scores saved on this device</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mb-6">
          {LEVELS.map((L) => (
            <button
              key={L.id}
              data-testid={`scores-tab-${L.id}`}
              onClick={() => setLv(L.id)}
              className={`btn-arcade text-[9px] px-3 py-3 ${lv === L.id ? "text-black" : "bg-slate-800 text-slate-300"}`}
              style={lv === L.id ? { background: L.accent } : undefined}
            >
              0{L.num} {L.char.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="arcade-panel p-5">
          <div className="font-head font-black italic text-white text-lg mb-3">{LEVELS.find((l) => l.id === lv).name}</div>
          <ScoresTable levelId={lv} />
        </div>
      </div>
    </div>
  );
};
