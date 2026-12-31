import { useEffect, useState } from "react";

let deferred = null;
const subs = new Set();
const notify = () => subs.forEach((f) => f(!!deferred));

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    notify();
  });
}

export const useInstallPrompt = () => {
  const [can, setCan] = useState(!!deferred);
  useEffect(() => {
    subs.add(setCan);
    return () => subs.delete(setCan);
  }, []);
  const install = async () => {
    if (!deferred) return;
    const e = deferred;
    deferred = null;
    notify();
    await e.prompt();
    await e.userChoice.catch(() => null);
  };
  return [can, install];
};

const isPhone = () =>
  window.matchMedia("(pointer: coarse)").matches && !window.matchMedia("(display-mode: standalone)").matches;

export const enterFullscreen = () => {
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!isPhone() || !req || document.fullscreenElement || document.webkitFullscreenElement) return;
  try {
    const p = req.call(el, { navigationUI: "hide" });
    if (p && p.catch) p.catch(() => {});
  } catch (e) { /* not allowed */ }
};

export const exitFullscreen = () => {
  const ex = document.exitFullscreen || document.webkitExitFullscreen;
  if (!(document.fullscreenElement || document.webkitFullscreenElement) || !ex) return;
  try {
    const p = ex.call(document);
    if (p && p.catch) p.catch(() => {});
  } catch (e) { /* ignore */ }
};
