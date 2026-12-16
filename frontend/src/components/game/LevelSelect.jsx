import { useEffect, useRef, useState } from "react";
import { ArrowLeft, MapPin, Flag } from "lucide-react";
import { LEVELS } from "@/game/levels";
import { bestScore } from "@/game/scores";
import { audio } from "@/game/audio";
import { DiffToggle } from "./Controls";
import { MiniLogo } from "./BuggyLogo";

const Bar = ({ label, en, v, color }) => (
  <div className="flex items-center gap-2">
    <span className="font-plex text-[11px] w-24 text-slate-300">{label} <span className="text-slate-500">{en}</span></span>
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className="w-4 h-3 border border-black" style={{ background: i <= v ? color : "#1e293b" }} />
      ))}
    </div>
  </div>
);

const Card = ({ L, i, selected, onPick, onHover }) => (
  <button
    data-testid={`level-card-${L.id}`}
    onClick={() => onPick(i)}
    onMouseEnter={() => onHover(i)}
    className={`char-card rise text-left bg-slate-900 border-[3px] border-black shadow-[6px_6px_0_#000] overflow-hidden flex flex-col ${selected ? "selected" : ""}`}
    style={{ animationDelay: `${i * 90}ms`, outline: selected ? `3px solid ${L.accent}` : "none" }}
  >
    <div className="relative h-40 sm:h-52 overflow-hidden" style={{ background: L.accent }}>
      <img src={L.img} alt={L.char} className="w-full h-full object-cover object-top" />
      <span className="absolute top-2 left-2 font-arcade text-2xl text-white" style={{ textShadow: "3px 3px 0 #000" }}>0{L.num}</span>
      <span className="absolute bottom-2 right-2 font-arcade text-[9px] bg-black text-white px-2 py-1">{L.char.toUpperCase()} · {L.charEn}</span>
    </div>
    <div className="p-4 flex flex-col gap-3 flex-1">
      <div>
        <div className="font-head font-black italic text-lg sm:text-xl text-white leading-tight">{L.name}</div>
        <div className="font-plex text-[11px] text-slate-400">{L.nameEn}</div>
      </div>
      <div className="font-plex text-xs text-slate-200">
        <span style={{ color: L.accent }}>{L.vehicle}</span> · <span className="text-slate-400">{L.vehicleEn}</span>
      </div>
      <div className="font-plex text-[11px] text-slate-300 flex items-center gap-1 flex-wrap">
        <MapPin size={12} /> {L.start} <span className="text-slate-500">→</span> <Flag size={12} /> {L.finish}
      </div>
      <div className="flex flex-col gap-1">
        <Bar label="Velocità" en="Speed" v={L.bars.speed} color="#ef4444" />
        <Bar label="Manovra" en="Handling" v={L.bars.handling} color="#38bdf8" />
        <Bar label="Robustezza" en="Armor" v={L.bars.armor} color="#fbbf24" />
      </div>
      <div className="mt-auto flex items-center justify-between pt-2 border-t border-slate-700">
        <span className="font-arcade text-[9px] text-slate-400">RECORD</span>
        <span data-testid={`level-best-${L.id}`} className="font-arcade text-xs text-yellow-300">{String(bestScore(L.id)).padStart(6, "0")}</span>
      </div>
    </div>
  </button>
);

export const LevelSelect = ({ onPick, onBack, diff, setDiff }) => {
  const [sel, setSel] = useState(0);
  const selRef = useRef(0);
  selRef.current = sel;
  useEffect(() => {
    const k = (e) => {
      if (e.code === "ArrowRight" || e.code === "KeyD") { setSel((s) => Math.min(2, s + 1)); audio.play("select"); }
      if (e.code === "ArrowLeft" || e.code === "KeyA") { setSel((s) => Math.max(0, s - 1)); audio.play("select"); }
      if (e.code === "Enter") onPick(selRef.current);
      if (e.code === "Escape") onBack();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onPick, onBack]);

  return (
    <div data-testid="level-select-screen" className="relative min-h-full w-full scanlines overflow-y-auto" style={{ background: "linear-gradient(180deg,#0369a1 0%,#38bdf8 55%,#fde68a 100%)" }}>
      <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-10 py-8 sm:py-12">
        <MiniLogo testid="select-logo" className="mb-6" />
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <button data-testid="back-to-title-btn" onClick={onBack} className="btn-arcade bg-white text-black p-3" aria-label="Indietro">
              <ArrowLeft size={18} />
            </button>
            <div>
              <h2 className="font-arcade text-base sm:text-lg text-white" style={{ textShadow: "3px 3px 0 #000" }}>SCEGLI IL LIVELLO</h2>
              <p className="font-plex text-xs text-white/90 mt-1">Choose your level · the racer is assigned automatically</p>
            </div>
          </div>
          <DiffToggle diff={diff} setDiff={setDiff} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {LEVELS.map((L, i) => (
            <Card key={L.id} L={L} i={i} selected={sel === i} onPick={onPick} onHover={setSel} />
          ))}
        </div>
        <p className="font-arcade text-[9px] text-black/70 mt-8">← → SELEZIONA · INVIO PER PARTIRE · ENTER TO START</p>
      </div>
    </div>
  );
};
