const BASE = "https://customer-assets-lqy194kg.emergentagent.net/job_stroller-prix--4i2kw22b/artifacts/";

// per level: 01_partenza / 01_arrivo, 02_..., 03_... (null = not uploaded yet, skipped safely)
export const CUTSCENES = {
  vestina: {
    start: BASE + "754f5a10016d40c0_01_partenza-ezgif.com-optimize.gif",
    finish: BASE + "7b2f491b0c2c9214_01_arrivo-ezgif.com-optimize.gif",
  },
  corso: {
    start: BASE + "ed03a92f828f948d_02_partenza-ezgif.com-optimize.gif",
    finish: BASE + "d63b92d21ea691ae_02_arrivo-ezgif.com-optimize.gif",
  },
  lungomare: {
    start: BASE + "382c27ddd73a7740_03_partenza-ezgif.com-optimize.gif",
    finish: BASE + "0cdd7be0f5903107_03_arrivo-ezgif.com-optimize.gif",
  },
};

export const CUTSCENE_MS = 3000;
const blobs = {};

export function loadCutscene(url) {
  if (!url) return Promise.resolve(null);
  if (!blobs[url]) {
    blobs[url] = fetch(url)
      .then((r) => (r.ok ? r.blob() : null))
      .catch(() => null);
  }
  return blobs[url].then((b) => (b ? URL.createObjectURL(b) : null));
}

export function preloadCutscenes(levelId) {
  const c = CUTSCENES[levelId] || {};
  loadCutscene(c.start).then((u) => u && URL.revokeObjectURL(u));
  loadCutscene(c.finish).then((u) => u && URL.revokeObjectURL(u));
}
