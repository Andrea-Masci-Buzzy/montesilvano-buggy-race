import { useEffect, useRef, useState } from "react";
import { Pause } from "lucide-react";
import { Game } from "@/game/engine";
import { LEVELS } from "@/game/levels";
import { Hud, PowerBar } from "./Hud";
import { TouchControls, KeyHints } from "./TouchControls";
import { EndModal, PauseModal } from "./Modals";
import { SoundToggle } from "./Controls";
import { Cutscene } from "./Cutscene";
import { CUTSCENES } from "@/game/cutscenes";
import { audio } from "@/game/audio";

export const GameScreen = ({ level, diff, muted, toggleMute, onRetry, onNext, onExit }) => {
  const box = useRef(null);
  const overlay = useRef(null);
  const game = useRef(null);
  const [hud, setHud] = useState(null);
  const [events, setEvents] = useState([]);
  const [count, setCount] = useState(null);
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState(null);
  const scenes = CUTSCENES[level.id] || {};
  const [intro, setIntro] = useState(!!scenes.start);
  const [outro, setOutro] = useState(false);

  useEffect(() => {
    const g = new Game({
      container: box.current,
      overlay: overlay.current,
      level,
      difficulty: diff,
      hold: !!scenes.start,
      cb: {
        onHud: setHud,
        onCount: (n) => {
          setCount(n);
          if (n === 0) setTimeout(() => setCount(null), 900);
        },
        onEvent: (e) => {
          setEvents((ev) => [...ev.slice(-1), e]);
          setTimeout(() => setEvents((ev) => ev.filter((x) => x.id !== e.id)), 1300);
        },
        onEnd: (r) => {
          if (r.win && scenes.finish) setOutro(true);
          else if (r.win) audio.stopMusic(true);
          setResult(r);
        },
        onPauseToggle: () => {
          if (g.state === "play" || g.state === "count") setPaused((p) => !p);
        },
      },
    });
    game.current = g;
    return () => g.dispose();
  }, [level, diff]);

  useEffect(() => {
    game.current && game.current.setPaused(paused);
  }, [paused]);

  return (
    <div data-testid="game-screen" className="relative w-full h-full overflow-hidden bg-sky-300 select-none scanlines">
      <div ref={box} className="absolute inset-0">
        <canvas ref={overlay} className="absolute inset-0 w-full h-full pointer-events-none z-10" />
      </div>
      <Hud hud={hud} level={level} />
      <PowerBar hud={hud} />
      <KeyHints />
      <TouchControls game={game} />
      <button
        data-testid="pause-btn"
        onClick={() => setPaused(true)}
        className="btn-arcade absolute z-30 bg-white text-black p-2 left-2 top-28 sm:left-4 lg:top-auto lg:left-auto lg:right-4 lg:bottom-4"
        aria-label="Pausa"
      >
        <Pause size={18} />
      </button>
      {count !== null && (
        <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none">
          <div key={count} data-testid="countdown" className="count-num font-arcade text-7xl sm:text-9xl" style={{ color: count === 0 ? "#4ade80" : "#fef08a", textShadow: "6px 6px 0 #000, -2px -2px 0 #ea580c" }}>
            {count === 0 ? "VIA!" : count}
          </div>
        </div>
      )}
      {events.map((e) => (
        <div key={e.id} data-testid="game-event-popup" className="pop-event absolute left-1/2 top-[34%] z-30 pointer-events-none text-center">
          <div className="font-arcade text-2xl sm:text-4xl whitespace-nowrap" style={{ color: e.color, textShadow: "4px 4px 0 #000" }}>{e.text}</div>
          {e.sub && <div className="font-plex font-bold text-xs sm:text-sm text-white mt-2 bg-black/60 px-2 py-1 inline-block">{e.sub}</div>}
        </div>
      ))}
      {paused && !result && (
        <PauseModal
          onResume={() => setPaused(false)}
          onRetry={onRetry}
          onExit={onExit}
          sound={<SoundToggle muted={muted} toggleMute={toggleMute} />}
        />
      )}
      {intro && <Cutscene url={scenes.start} kind="start" onDone={() => { setIntro(false); game.current && game.current.begin(); }} />}
      {outro && <Cutscene url={scenes.finish} kind="finish" onDone={() => { setOutro(false); audio.stopMusic(true); }} />}
      {result && !outro && (
        <EndModal result={result} level={level} diff={diff} isLast={level.num === LEVELS.length} onRetry={onRetry} onNext={onNext} onExit={onExit} />
      )}
    </div>
  );
};
