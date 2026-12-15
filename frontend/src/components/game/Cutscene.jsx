import { useEffect, useRef, useState } from "react";
import { loadCutscene, CUTSCENE_MS } from "@/game/cutscenes";

const LOAD_TIMEOUT = 8000;

export const Cutscene = ({ url, kind, onDone }) => {
  const [src, setSrc] = useState(null);
  const done = useRef(false);
  const finish = useRef(() => {});
  finish.current = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };

  useEffect(() => {
    let obj = null;
    if (!url) { finish.current(); return; }
    const t1 = setTimeout(() => finish.current(), LOAD_TIMEOUT);
    loadCutscene(url).then((u) => {
      if (done.current) { u && URL.revokeObjectURL(u); return; }
      if (!u) return finish.current();
      obj = u;
      setSrc(u);
    });
    return () => { clearTimeout(t1); obj && URL.revokeObjectURL(obj); };
  }, [url]);

  const onLoad = () => setTimeout(() => finish.current(), CUTSCENE_MS);

  return (
    <div
      data-testid={`cutscene-${kind}`}
      onClick={() => src && finish.current()}
      className="absolute inset-0 z-[60] bg-black flex items-center justify-center cursor-pointer"
    >
      {src ? (
        <img data-testid={`cutscene-${kind}-gif`} src={src} alt="" onLoad={onLoad} onError={() => finish.current()} className="w-full h-full object-contain cutscene-in" style={{ imageRendering: "pixelated" }} />
      ) : (
        <div data-testid="cutscene-loading" className="font-arcade text-yellow-200 text-sm animate-pulse">CARICAMENTO...</div>
      )}
      {src && (
        <div className="absolute bottom-3 right-4 font-arcade text-[10px] text-white/70">TOCCA PER SALTARE · TAP TO SKIP</div>
      )}
    </div>
  );
};
