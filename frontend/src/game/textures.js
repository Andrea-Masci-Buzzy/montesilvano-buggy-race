import * as THREE from "three";

const cache = new Map();

export function canvasTex(key, w, h, draw, repeat = false) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  cache.set(key, t);
  return t;
}

function speckle(g, w, h, base, n, a = 0.08) {
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    g.fillStyle = Math.random() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
    const s = 1 + ((Math.random() * 3) | 0);
    g.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, s, s);
  }
}

export const roadTex = (lines) =>
  canvasTex("road" + lines.join(","), 128, 256, (g, w, h) => {
    speckle(g, w, h, "#434b5c", 1600, 0.1);
    g.fillStyle = "#eef2f7";
    g.fillRect(3, 0, 3, h);
    g.fillRect(w - 6, 0, 3, h);
    for (const u of lines) g.fillRect(Math.round(u * w) - 2, 0, 4, h * 0.45);
  }, true);

export const bikeTex = () =>
  canvasTex("bike", 64, 128, (g, w, h) => {
    speckle(g, w, h, "#475569", 500, 0.1);
    g.fillStyle = "#4ade80";
    g.fillRect(w / 2 - 2, 0, 4, h * 0.4);
    g.fillStyle = "#e2e8f0";
    g.fillRect(1, 0, 2, h);
    g.fillRect(w - 3, 0, 2, h);
  }, true);

export const tileTex = (base, line, key) =>
  canvasTex("tile" + key, 64, 64, (g, w, h) => {
    speckle(g, w, h, base, 300, 0.06);
    g.fillStyle = line;
    for (let i = 0; i < 4; i++) {
      g.fillRect(i * 16, 0, 1, h);
      g.fillRect(0, i * 16, w, 1);
    }
  }, true);

export const grassTex = () => canvasTex("grass", 64, 64, (g, w, h) => speckle(g, w, h, "#4caf50", 500, 0.12), true);
export const sandTex = () => canvasTex("sand", 64, 64, (g, w, h) => speckle(g, w, h, "#f4d9a0", 500, 0.08), true);

export const facadeTex = (wall, style) =>
  canvasTex("fac" + wall + style, 32, 32, (g) => {
    speckle(g, 32, 32, wall, 40, 0.06);
    if (style === "shutter") {
      g.fillStyle = "#1e293b"; g.fillRect(11, 7, 10, 17);
      g.fillStyle = "#15803d"; g.fillRect(5, 7, 6, 17); g.fillRect(21, 7, 6, 17);
      g.fillStyle = "#f8fafc"; g.fillRect(4, 24, 24, 2);
    } else if (style === "cream") {
      g.fillStyle = "#e7dcc0"; g.fillRect(0, 0, 32, 2);
      g.fillStyle = "#ffffff"; g.fillRect(8, 5, 16, 20);
      g.fillStyle = "#3f4a5a"; g.fillRect(10, 7, 12, 17);
      g.fillStyle = "#8aa4bf"; g.fillRect(11, 8, 4, 6);
      g.fillStyle = "#d6c7a1"; g.fillRect(6, 24, 20, 2);
    } else if (style === "hotel") {
      g.fillStyle = "#7dd3fc"; g.fillRect(3, 5, 26, 18);
      g.fillStyle = "#e0f2fe"; g.fillRect(5, 7, 6, 4);
      g.fillStyle = "#ffffff"; g.fillRect(0, 25, 32, 3); g.fillRect(15, 5, 2, 18);
    } else {
      g.fillStyle = "#334155"; g.fillRect(6, 6, 20, 19);
      g.fillStyle = "#94a3b8"; g.fillRect(8, 8, 5, 6);
      g.fillStyle = "#fff7ed"; g.fillRect(4, 25, 24, 2);
    }
  }, true);

export const stripeTex = (c1, c2, n = 6) =>
  canvasTex("str" + c1 + c2 + n, 64, 16, (g, w, h) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? c2 : c1;
      g.fillRect((i * w) / n, 0, w / n + 1, h);
    }
  });

export const diagTex = (c1, c2, key) =>
  canvasTex("diag" + key, 128, 32, (g, w, h) => {
    g.fillStyle = c1; g.fillRect(0, 0, w, h);
    g.fillStyle = c2;
    for (let x = -32; x < w + 32; x += 32) {
      g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, h); g.lineTo(x + 32, 0); g.lineTo(x + 16, 0); g.fill();
    }
    g.strokeStyle = "#111"; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
  });

export const brickTex = () =>
  canvasTex("brick", 64, 32, (g, w, h) => {
    g.fillStyle = "#e5d3b3"; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++)
      for (let c = -1; c < 4; c++) {
        g.fillStyle = ["#b45309", "#9a3412", "#c2410c"][(r + c + 3) % 3];
        g.fillRect(c * 16 + (r % 2) * 8 + 1, r * 8 + 1, 14, 6);
      }
  });

export const checkerTex = () =>
  canvasTex("check", 64, 16, (g) => {
    for (let x = 0; x < 16; x++)
      for (let y = 0; y < 4; y++) {
        g.fillStyle = (x + y) % 2 ? "#111" : "#fff";
        g.fillRect(x * 4, y * 4, 4, 4);
      }
  }, true);

export const textTex = (text, bg = "#fbbf24", fg = "#111", border = "#111") =>
  canvasTex("txt" + text + bg + fg, 512, 112, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = border; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = fg;
    g.textAlign = "center"; g.textBaseline = "middle";
    let size = 64;
    g.font = `900 ${size}px Impact, "Arial Black", sans-serif`;
    while (g.measureText(text).width > w - 40 && size > 20) {
      size -= 4;
      g.font = `900 ${size}px Impact, "Arial Black", sans-serif`;
    }
    g.fillText(text, w / 2, h / 2 + 4);
  });

export const decoWallTex = () =>
  canvasTex("decowall", 32, 16, (g, w, h) => {
    speckle(g, w, h, "#efe6d2", 30, 0.05);
    g.fillStyle = "#4b5563"; g.fillRect(0, 0, w, 2);
    g.fillStyle = "#cbbf9f"; g.fillRect(0, h - 2, w, 2);
    g.fillStyle = "#b9ad8c";
    for (const cx of [8, 24]) {
      g.beginPath(); g.moveTo(cx, 4); g.lineTo(cx + 4, 8); g.lineTo(cx, 12); g.lineTo(cx - 4, 8); g.fill();
    }
    g.fillStyle = "#efe6d2"; g.fillRect(7, 7, 2, 2); g.fillRect(23, 7, 2, 2);
  }, true);

export const muralTex = (seed) =>
  canvasTex("mural" + seed, 128, 64, (g, w, h) => {
    g.fillStyle = "#38bdf8"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#22d3ee";
    for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse((i * 29 + seed * 13) % w, (i * 17) % h, 26, 9, 0.6, 0, Math.PI * 2); g.fill(); }
    const faces = [[30, 34, "#0e7490", "#e0f2fe"], [86, 30, "#1e3a8a", "#bae6fd"], [116, 44, "#0891b2", "#f0f9ff"]];
    faces.forEach(([cx, cy, dark, light], k) => {
      const x = (cx + seed * 23) % w;
      g.fillStyle = light; g.beginPath(); g.ellipse(x, cy, 16, 22, 0.15 * (k - 1), 0, Math.PI * 2); g.fill();
      g.fillStyle = dark; g.beginPath(); g.ellipse(x - 4, cy - 14, 18, 10, 0.3, 0, Math.PI * 2); g.fill();
      g.fillRect(x - 8, cy - 2, 6, 3); g.fillRect(x + 3, cy - 2, 6, 3);
      g.fillStyle = "#0f172a"; g.fillRect(x - 6, cy - 2, 2, 2); g.fillRect(x + 5, cy - 2, 2, 2);
      g.fillStyle = dark; g.fillRect(x - 1, cy + 1, 2, 6);
      g.fillStyle = "#f97316"; g.fillRect(x - 5, cy + 10, 10, 3);
    });
    g.strokeStyle = "#ffffff"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, 56); for (let x = 0; x <= w; x += 8) g.lineTo(x, 56 + Math.sin(x / 10 + seed) * 4); g.stroke();
  }, true);

export const ribbonTex = () =>
  canvasTex("ribbon", 32, 16, (g, w, h) => {
    g.fillStyle = "#1e293b"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#7dd3fc"; g.fillRect(2, 3, 12, 5); g.fillRect(18, 3, 12, 5);
    g.fillStyle = "#f8fafc"; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); g.fillRect(15, 0, 2, h); g.fillRect(31, 0, 1, h);
  }, true);
