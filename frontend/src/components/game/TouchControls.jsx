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
      style={{ touchAction: "none", WebkitTapHighlightColor: "transparent" }}
      className={`touch-btn pointer-events-auto flex flex-col items-center justify-center font-arcade text-[9px] ${on ? "pressed" : ""} ${className}`}
    >
      {children}
    </button>
  );
};

const PAD = { paddingBottom: "max(12px, env(safe-area-inset-bottom))", paddingLeft: "max(12px, env(safe-area-inset-left))", paddingRight: "max(12px, env(safe-area-inset-right))", touchAction: "none" };

export const TouchControls = ({ game }) => (
  <div data-testid="touch-controls" style={PAD} className="absolute inset-x-0 bottom-0 z-30 pt-3 flex justify-between items-end gap-2 pointer-events-none select-none lg:hidden">
    <TBtn k="left" game={game} testid="btn-touch-left" label="Sinistra" className="w-[76px] h-[76px] sm:w-24 sm:h-24 rounded-2xl bg-white/90 text-black shrink-0">
      <ChevronLeft size={40} strokeWidth={3} />
    </TBtn>
    <div className="flex gap-3 items-end">
      <TBtn k="boost" game={game} testid="btn-touch-turbo" label="Turbo" className="w-16 h-16 [@media(min-width:640px)_and_(min-height:600px)]:w-20 [@media(min-width:640px)_and_(min-height:600px)]:h-20 rounded-full bg-sky-400 text-black shrink-0">
        <Zap size={24} /> TURBO
      </TBtn>
      <TBtn k="hop" game={game} testid="btn-touch-hop" label="Salta" className="w-[72px] h-[72px] [@media(min-width:640px)_and_(min-height:600px)]:w-[88px] [@media(min-width:640px)_and_(min-height:600px)]:h-[88px] rounded-full bg-yellow-400 text-black shrink-0">
        <ArrowUpFromLine size={26} /> SALTA
      </TBtn>
    </div>
    <TBtn k="right" game={game} testid="btn-touch-right" label="Destra" className="w-[76px] h-[76px] sm:w-24 sm:h-24 rounded-2xl bg-white/90 text-black shrink-0">
      <ChevronRight size={40} strokeWidth={3} />
    </TBtn>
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
