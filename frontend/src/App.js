import { useEffect, useState } from "react";
import "@/App.css";
import { TitleScreen } from "@/components/game/TitleScreen";
import { LevelSelect } from "@/components/game/LevelSelect";
import { ScoresScreen } from "@/components/game/ScoresScreen";
import { GameScreen } from "@/components/game/GameScreen";
import { LEVELS } from "@/game/levels";
import { audio } from "@/game/audio";
import { preloadCutscenes } from "@/game/cutscenes";
import { enterFullscreen, exitFullscreen } from "@/game/pwa";

function App() {
  const [screen, setScreen] = useState("title");
  const [diff, setDiffState] = useState(localStorage.getItem("mbp_diff") || "facile");
  const [levelIdx, setLevelIdx] = useState(0);
  const [muted, setMuted] = useState(audio.muted);
  const [runId, setRunId] = useState(0);

  const setDiff = (d) => {
    setDiffState(d);
    localStorage.setItem("mbp_diff", d);
    audio.play("select");
  };
  const toggleMute = () => {
    audio.setMuted(!muted);
    setMuted(!muted);
  };

  useEffect(() => {
    const menu = screen !== "game";
    const kick = () => {
      if (menu && !audio.isPlaying("title")) audio.startMusic("title");
    };
    if (menu) audio.startMusic("title");
    window.addEventListener("pointerdown", kick);
    window.addEventListener("keydown", kick);
    return () => {
      window.removeEventListener("pointerdown", kick);
      window.removeEventListener("keydown", kick);
    };
  }, [screen]);

  useEffect(() => {
    if (screen === "select") LEVELS.forEach((l) => preloadCutscenes(l.id));
  }, [screen]);

  const startLevel = (i) => {
    enterFullscreen();
    setLevelIdx(i);
    setRunId((r) => r + 1);
    setScreen("game");
  };

  return (
    <div className="App">
      {screen === "title" && (
        <TitleScreen onPlay={() => setScreen("select")} onScores={() => setScreen("scores")} diff={diff} setDiff={setDiff} muted={muted} toggleMute={toggleMute} />
      )}
      {screen === "select" && <LevelSelect onPick={startLevel} onBack={() => setScreen("title")} diff={diff} setDiff={setDiff} />}
      {screen === "scores" && <ScoresScreen onBack={() => setScreen("title")} />}
      {screen === "game" && (
        <GameScreen
          key={runId}
          level={LEVELS[levelIdx]}
          diff={diff}
          muted={muted}
          toggleMute={toggleMute}
          onRetry={() => startLevel(levelIdx)}
          onNext={() => startLevel(Math.min(levelIdx + 1, LEVELS.length - 1))}
          onExit={() => { exitFullscreen(); setScreen("select"); }}
        />
      )}
    </div>
  );
}

export default App;
