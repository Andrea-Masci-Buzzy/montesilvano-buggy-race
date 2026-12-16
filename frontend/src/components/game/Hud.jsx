import { Heart, Zap, Shield, Flag } from "lucide-react";

const Box = ({ label, en, color, children, testid }) => (
  <div data-testid={testid} className="arcade-panel px-3 py-2" style={{ borderColor: color }}>
    <div className="font-arcade text-[8px] sm:text-[9px] tracking-wider" style={{ color }}>
      {label} <span className="text-slate-400">· {en}</span>
    </div>
    {children}
  </div>
);

export const Hud = ({ hud, level }) => {
  if (!hud) return null;
  const t = Math.max(0, hud.time);
  const low = t < 10;
  const pct = hud.progress * 100;
  return (
    <div className="absolute inset-x-0 top-0 z-20 pointer-events-none p-2 sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-2">
          <Box label="PUNTI" en="SCORE" color="#FBBF24" testid="hud-score">
            <div className="font-arcade text-sm sm:text-xl text-white mt-1" data-testid="hud-score-value">{String(hud.score).padStart(6, "0")}</div>
          </Box>
          <div className="hidden sm:block font-arcade text-[8px] bg-black/70 text-white px-2 py-1 border-2 border-black w-fit" data-testid="hud-level-badge">
            L{level.num} · {level.char.toUpperCase()}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2 flex-1 max-w-xl">
          <div data-testid="hud-timer" className={`arcade-panel px-4 sm:px-6 py-1 sm:py-2 text-center ${low ? "!border-red-500" : ""}`}>
            <div className="font-arcade text-[8px] sm:text-[9px] text-red-400">TEMPO <span className="text-slate-400">· TIME</span></div>
            <div data-testid="hud-timer-value" className={`font-arcade text-3xl sm:text-5xl leading-none mt-1 ${low ? "text-red-500 blink-fast" : "text-yellow-200"}`} style={{ textShadow: "3px 3px 0 #000" }}>
              {Math.ceil(t)}
            </div>
          </div>
          <div data-testid="hud-progress" className="w-full px-1">
            <div className="relative h-4 sm:h-5 bg-slate-900/85 border-[3px] border-black">
              <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-400 to-yellow-300" style={{ width: `${pct}%` }} />
              <div className="absolute -top-2 h-7 w-7 -ml-3.5 rounded-full border-[3px] border-black flex items-center justify-center text-[9px] font-arcade" style={{ left: `${pct}%`, background: level.accent }}>
                {level.num}
              </div>
              <div className="absolute right-0 inset-y-0 w-4 checker" />
            </div>
            <div className="flex justify-between font-arcade text-[7px] sm:text-[8px] text-white mt-1" style={{ textShadow: "1px 1px 0 #000" }}>
              <span className="hidden sm:inline">{level.start.toUpperCase()}</span>
              <span data-testid="hud-distance">{Math.round(pct)}%</span>
              <span className="flex items-center gap-1"><Flag size={10} /> <span className="hidden sm:inline">{level.finish.toUpperCase()}</span></span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          <Box label="CUORI" en="LIVES" color="#F87171" testid="hud-lives">
            <div className={`mt-1 gap-1 ${(hud.maxLives || 3) > 3 ? "grid grid-cols-3 sm:flex" : "flex"}`}>
              {Array.from({ length: hud.maxLives || 3 }, (_, i) => (
                <Heart key={i} size={20} className={i < hud.lives ? "heart-beat" : ""} fill={i < hud.lives ? "#ef4444" : "#334155"} color="#000" style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
          </Box>
          <div className="font-arcade text-[9px] sm:text-xs bg-black/70 text-sky-300 px-2 py-1 border-2 border-black" data-testid="hud-speed">
            {hud.speed} KM/H
          </div>
        </div>
      </div>
    </div>
  );
};

export const PowerBar = ({ hud }) => {
  if (!hud) return null;
  return (
    <div className="absolute left-1/2 -translate-x-1/2 bottom-[150px] lg:bottom-6 z-20 pointer-events-none flex flex-col items-center gap-2">
      <div className="flex gap-2">
        {hud.boostT > 0 && (
          <span data-testid="hud-powerup-turbo" className="font-arcade text-[9px] bg-sky-400 text-black border-2 border-black px-2 py-1 flex items-center gap-1">
            <Zap size={12} /> TURBO {hud.boostT.toFixed(1)}
          </span>
        )}
        {hud.shieldT > 0 && (
          <span data-testid="hud-powerup-shield" className="font-arcade text-[9px] bg-yellow-400 text-black border-2 border-black px-2 py-1 flex items-center gap-1">
            <Shield size={12} /> CIUCCIO {hud.shieldT.toFixed(1)}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        <span className="font-arcade text-[8px] text-white" style={{ textShadow: "1px 1px 0 #000" }}>TURBO</span>
        <div data-testid="hud-turbo-meter" className="w-36 sm:w-48 h-3 bg-slate-900/85 border-2 border-black">
          <div className={`h-full ${hud.boostT > 0 ? "bg-sky-300" : "bg-orange-500"} stripe-bar`} style={{ width: `${hud.boostT > 0 ? 100 : hud.turbo}%` }} />
        </div>
      </div>
    </div>
  );
};
