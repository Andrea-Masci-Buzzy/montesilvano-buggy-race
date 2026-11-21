import { useState } from "react";
import { ChevronLeft, ChevronRight, ArrowUpFromLine, Zap } from "lucide-react";

const TBtn = ({ k, game, className, children, testid, label }) => {
  const [on, setOn] = useState(false);
  const set = (v) => (e) => {
    e.preventDefault();
    setOn(v);
    game.current && game.current.setInput(k, v);
  };
  return (
    <button
      data-testid={testid}
      aria-label={label}
      onPointerDown={set(true)}
      onPointerUp={set(false)}
      onPointerLeave={set(false)}
      onPointerCancel={set(false)}
      onContextMenu={(e) => e.preventDefault()}
      className={`touch-btn pointer-events-auto flex flex-col items-center justify-center font-arcade text-[9px] ${on ? "pressed" : ""} ${className}`}
    >
      {children}
    </button>
  );
};

export const TouchControls = ({ game }) => (
  <div data-testid="touch-controls" className="absolute inset-x-0 bottom-0 z-30 p-3 sm:p-5 flex justify-between items-end pointer-events-none lg:hidden">
    <div className="flex gap-3">
      <TBtn k="left" game={game} testid="btn-touch-left" label="Sinistra" className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white/90 text-black">
        <ChevronLeft size={40} strokeWidth={3} />
      </TBtn>
      <TBtn k="right" game={game} testid="btn-touch-right" label="Destra" className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white/90 text-black">
        <ChevronRight size={40} strokeWidth={3} />
      </TBtn>
    </div>
    <div className="flex gap-3 items-end">
      <TBtn k="boost" game={game} testid="btn-touch-turbo" label="Turbo" className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-sky-400 text-black">
        <Zap size={28} /> TURBO
      </TBtn>
      <TBtn k="hop" game={game} testid="btn-touch-hop" label="Salta" className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-yellow-400 text-black">
        <ArrowUpFromLine size={30} /> SALTA
      </TBtn>
    </div>
  </div>
);

export const KeyHints = () => (
  <div data-testid="key-hints" className="hidden lg:block absolute left-4 bottom-4 z-20 pointer-events-none font-arcade text-[8px] leading-5 text-white bg-black/60 border-2 border-black px-3 py-2">
    ← → / A D <span className="text-slate-400">STERZA · STEER</span><br />
    SPAZIO <span className="text-slate-400">SALTA · HOP</span><br />
    ↑ / W <span className="text-slate-400">TURBO</span> · ↓ / S <span className="text-slate-400">FRENA</span><br />
    P / ESC <span className="text-slate-400">PAUSA</span>
  </div>
);
