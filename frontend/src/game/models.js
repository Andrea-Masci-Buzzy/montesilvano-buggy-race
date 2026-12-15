import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import * as TX from "./textures";

const mats = new Map();
export function mat(color, emissive = 0) {
  const k = color + "|" + emissive;
  if (!mats.has(k)) {
    const m = new THREE.MeshLambertMaterial({ color, emissive, flatShading: true });
    m.userData.plain = !emissive;
    mats.set(k, m);
  }
  return mats.get(k);
}

const VC_MAT = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
// Merge all static child meshes of root into one vertex-colored mesh (+ one per textured material).
export function bake(root, skip = []) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map();
  const removed = [];
  const m4 = new THREE.Matrix4();
  const walk = (o) => {
    for (const c of [...o.children]) {
      if (skip.includes(c)) continue;
      if (c.isMesh && !c.isInstancedMesh && !Array.isArray(c.material)) {
        m4.multiplyMatrices(inv, c.matrixWorld);
        const g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
        const keep = c.material === VC_MAT ? ["position", "normal", "uv", "color"] : ["position", "normal", "uv"];
        for (const name of Object.keys(g.attributes)) if (!keep.includes(name)) g.deleteAttribute(name);
        if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        g.clearGroups();
        g.applyMatrix4(m4);
        const plain = c.material.userData.plain;
        if (plain) {
          const n = g.attributes.position.count, col = new Float32Array(n * 3), cc = c.material.color;
          for (let i = 0; i < n; i++) { col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b; }
          g.setAttribute("color", new THREE.BufferAttribute(col, 3));
        }
        const key = plain ? VC_MAT : c.material;
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(g);
        removed.push(c);
      }
      walk(c);
    }
  };
  walk(root);
  for (const c of removed) c.parent.remove(c);
  for (const [material, list] of buckets) {
    const merged = mergeGeometries(list);
    list.forEach((g) => g.dispose());
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
  return root;
}
export function bakeAnimated(root) {
  const u = root.userData || {};
  const limbs = u.legs4 || [...(u.legs || []), ...(u.arms || [])];
  limbs.forEach((l) => bake(l));
  return bake(root, limbs);
}
export function tmat(tex, color = 0xffffff) {
  const k = "t" + tex.uuid + color;
  if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ map: tex, color }));
  return mats.get(k);
}
const BOX = new THREE.BoxGeometry(1, 1, 1);
const geos = new Map();
const cylGeo = (rt, rb, h, s) => {
  const k = `${rt}_${rb}_${h}_${s}`;
  if (!geos.has(k)) geos.set(k, new THREE.CylinderGeometry(rt, rb, h, s));
  return geos.get(k);
};
const M = (m) => (typeof m === "number" ? mat(m) : m);

export function bx(p, w, h, d, m, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(BOX, M(m));
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  if (p) p.add(mesh);
  return mesh;
}
export function cy(p, rt, rb, h, s, m, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(cylGeo(rt, rb, h, s), M(m));
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  if (p) p.add(mesh);
  return mesh;
}
function wheel(p, r, t, x, y, z, color = 0x111111, hub = 0xd1d5db) {
  cy(p, r, r, t, 8, color, x, y, z).rotation.z = Math.PI / 2;
  cy(p, r * 0.45, r * 0.45, t + 0.03, 6, hub, x, y, z).rotation.z = Math.PI / 2;
}
const rnd = (rng, arr) => arr[(rng() * arr.length) | 0];

// ---------- PEOPLE ----------
export function makePerson(o = {}) {
  const g = new THREE.Group();
  const { skin = 0xf1c27d, shirt = 0x2563eb, pants = 0x1f2937, hair = 0x3f2a1d, style = "short", shoes = 0x111827, dress = null, cap = 0xef4444 } = o;
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(s * 0.13, 0.9, 0);
    bx(leg, 0.19, 0.82, 0.22, pants, 0, -0.41, 0);
    bx(leg, 0.21, 0.12, 0.34, shoes, 0, -0.84, -0.05);
    g.add(leg);
    legs.push(leg);
  }
  if (dress) bx(g, 0.62, 0.5, 0.42, dress, 0, 0.82, 0);
  bx(g, 0.56, 0.66, 0.32, shirt, 0, 1.22, 0);
  bx(g, 0.34, 0.36, 0.34, skin, 0, 1.76, 0);
  bx(g, 0.06, 0.06, 0.02, 0x111111, -0.08, 1.8, -0.175);
  bx(g, 0.06, 0.06, 0.02, 0x111111, 0.08, 1.8, -0.175);
  if (style === "cap") {
    bx(g, 0.38, 0.12, 0.38, cap, 0, 1.98, 0);
    bx(g, 0.36, 0.04, 0.22, cap, 0, 1.93, -0.27);
  } else if (style !== "bald") {
    bx(g, 0.37, 0.12, 0.37, hair, 0, 1.97, 0);
    bx(g, 0.37, 0.24, 0.08, hair, 0, 1.82, 0.16);
    if (style === "bun") bx(g, 0.2, 0.2, 0.2, hair, 0, 2.1, 0.1);
    if (style === "pony") bx(g, 0.12, 0.4, 0.12, hair, 0, 1.75, 0.26);
    if (style === "long") bx(g, 0.37, 0.45, 0.1, hair, 0, 1.6, 0.17);
  }
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.36, 1.5, 0);
    bx(arm, 0.15, 0.62, 0.18, shirt, 0, -0.3, 0);
    bx(arm, 0.13, 0.12, 0.15, skin, 0, -0.64, 0);
    g.add(arm);
    arms.push(arm);
  }
  g.userData = { legs, arms };
  return g;
}

export function animatePerson(g, phase, amp, swingArms = true) {
  const u = g.userData;
  if (!u || !u.legs) return;
  const s = Math.sin(phase) * amp;
  u.legs[0].rotation.x = s;
  u.legs[1].rotation.x = -s;
  if (swingArms) {
    u.arms[0].rotation.x = -s * 0.8;
    u.arms[1].rotation.x = s * 0.8;
  }
}

const SKINS = [0xf1c27d, 0xe0ac69, 0xc68642, 0xffdbac, 0x8d5524];
const SHIRTS = [0xef4444, 0x22c55e, 0x3b82f6, 0xf97316, 0xeab308, 0x14b8a6, 0xf472b6, 0xffffff];

function pedestrian(rng) {
  return makePerson({ skin: rnd(rng, SKINS), shirt: rnd(rng, SHIRTS), pants: rnd(rng, [0x1f2937, 0x1e40af, 0x78350f, 0x374151]), hair: rnd(rng, [0x111827, 0x3f2a1d, 0x92400e, 0xfde68a]), style: rnd(rng, ["short", "long", "pony", "bald"]) });
}
function elder(rng) {
  const g = makePerson({ skin: 0xf0c8a0, shirt: rnd(rng, [0x7c2d12, 0x1e3a8a, 0x365314, 0x57534e]), pants: 0x44403c, hair: 0xe5e7eb, style: rnd(rng, ["bun", "short", "bald"]), dress: rng() < 0.5 ? 0x334155 : null });
  bx(g, 0.3, 0.38, 0.22, 0xfef3c7, 0.5, 0.75, 0);
  bx(g, 0.1, 0.1, 0.1, 0xef4444, 0.5, 1.0, 0);
  bx(g, 0.08, 0.12, 0.08, 0x22c55e, 0.45, 1.0, 0.04);
  return g;
}
function shopper(rng) {
  const g = makePerson({ skin: rnd(rng, [...SKINS, 0x5c3a21]), shirt: rnd(rng, SHIRTS), pants: rnd(rng, [0x1f2937, 0x44403c, 0x1e40af]), hair: rnd(rng, [0xe5e7eb, 0x3f2a1d, 0x111827]), style: rnd(rng, ["bun", "short", "long"]), dress: rng() < 0.4 ? rnd(rng, [0x7f1d1d, 0x334155, 0x0f766e]) : null });
  for (const s of [-1, 1]) {
    const arm = g.userData.arms[s < 0 ? 0 : 1];
    const bag = rnd(rng, [0xfef3c7, 0xf472b6, 0x60a5fa, 0xfacc15, 0x4ade80]);
    bx(arm, 0.32, 0.36, 0.26, bag, s * 0.08, -0.85, 0);
    bx(arm, 0.12, 0.12, 0.12, rnd(rng, [0xef4444, 0xf97316, 0x84cc16]), s * 0.02, -0.62, 0.04);
    bx(arm, 0.1, 0.16, 0.1, 0x16a34a, s * 0.12, -0.6, -0.05);
  }
  return g;
}
export function parasol(rng) {
  const g = new THREE.Group();
  cy(g, 0.05, 0.05, 2.6, 5, 0x9ca3af, 0, 1.3, 0);
  const c = rnd(rng, [["#dc2626", "#ffffff"], ["#16a34a", "#fef08a"], ["#2563eb", "#ffffff"], ["#f97316", "#fef3c7"]]);
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.55, 8), tmat(TX.stripeTex(c[0], c[1], 8)));
  top.position.y = 2.65;
  top.castShadow = true;
  g.add(top);
  for (let i = 0; i < 3; i++) {
    bx(g, 0.6, 0.4, 0.6, 0xb45309, -0.35 + (i % 2) * 0.7, 0.2 + (i === 2 ? 0.4 : 0), i === 2 ? 0 : 0.1);
    bx(g, 0.5, 0.12, 0.5, rnd(rng, [0xef4444, 0xf97316, 0x84cc16, 0xfacc15, 0x7c3aed]), -0.35 + (i % 2) * 0.7, 0.45 + (i === 2 ? 0.4 : 0), i === 2 ? 0 : 0.1);
  }
  return g;
}
export function makeStall(rng) {
  return stall(rng);
}

function tourist(rng) {
  const g = makePerson({ skin: rnd(rng, [0xffdbac, 0xf4a582, 0xf1c27d]), shirt: rnd(rng, [0xf97316, 0x06b6d4, 0xfacc15, 0xec4899]), pants: 0xfef3c7, hair: rnd(rng, [0xfde68a, 0x92400e, 0x111827]), style: rnd(rng, ["cap", "short", "long"]), cap: 0xffffff });
  const um = new THREE.Group();
  cy(um, 0.03, 0.03, 2.2, 5, 0xe5e7eb, 0, 0, 0);
  cy(um, 0.18, 0.05, 1.3, 8, tmat(TX.stripeTex(rnd(rng, ["#ef4444", "#2563eb", "#16a34a"]), "#ffffff", 8)), 0, 0.5, 0);
  um.position.set(0.3, 1.6, 0.25);
  um.rotation.x = 1.0;
  g.add(um);
  return g;
}
function dog(rng) {
  const g = new THREE.Group();
  const c = rnd(rng, [0x92400e, 0xf5f5f4, 0x1c1917, 0xd6a35c]);
  bx(g, 0.38, 0.36, 0.85, c, 0, 0.55, 0);
  bx(g, 0.32, 0.32, 0.34, c, 0, 0.82, -0.52);
  bx(g, 0.2, 0.14, 0.18, 0x292524, 0, 0.76, -0.74);
  bx(g, 0.08, 0.16, 0.06, 0x292524, -0.12, 1.03, -0.5);
  bx(g, 0.08, 0.16, 0.06, 0x292524, 0.12, 1.03, -0.5);
  bx(g, 0.07, 0.07, 0.35, c, 0, 0.82, 0.55).rotation.x = -0.6;
  bx(g, 0.34, 0.06, 0.06, 0xdc2626, 0, 0.72, -0.38);
  const legs = [];
  for (const [x, z] of [[-0.13, -0.3], [0.13, 0.3], [0.13, -0.3], [-0.13, 0.3]]) {
    const l = new THREE.Group();
    l.position.set(x, 0.4, z);
    bx(l, 0.1, 0.4, 0.1, c, 0, -0.2, 0);
    g.add(l);
    legs.push(l);
  }
  g.userData = { legs: [legs[0], legs[2]], legs4: legs, arms: [legs[1], legs[3]] };
  return g;
}

// ---------- PLAYER ----------
function handle(g, color, y, z, width = 0.72) {
  bx(g, width, 0.07, 0.07, 0x111827, 0, y, z);
  bx(g, 0.05, 0.05, 0.7, color, -0.33, y - 0.15, z - 0.3).rotation.x = -0.45;
  bx(g, 0.05, 0.05, 0.7, color, 0.33, y - 0.15, z - 0.3).rotation.x = -0.45;
}
function baby(g, y, z, bonnet) {
  bx(g, 0.22, 0.22, 0.22, 0xffdbac, 0, y, z);
  bx(g, 0.26, 0.1, 0.26, bonnet, 0, y + 0.13, z);
}
function pramVintage() {
  const g = new THREE.Group();
  bx(g, 0.8, 0.5, 1.15, 0x1e3a8a, 0, 0.95, 0);
  bx(g, 0.84, 0.08, 1.19, 0xe5e7eb, 0, 1.22, 0);
  bx(g, 0.82, 0.5, 0.5, 0x172554, 0, 1.45, 0.34);
  baby(g, 1.3, -0.12, 0xfbcfe8);
  for (const s of [-1, 1]) {
    bx(g, 0.06, 0.06, 1.2, 0x9ca3af, s * 0.36, 0.55, 0);
    bx(g, 0.06, 0.32, 0.06, 0xd1d5db, s * 0.36, 0.72, 0.4);
    bx(g, 0.06, 0.32, 0.06, 0xd1d5db, s * 0.36, 0.72, -0.4);
    wheel(g, 0.37, 0.08, s * 0.47, 0.37, 0.44, 0x111111, 0xf8fafc);
    wheel(g, 0.37, 0.08, s * 0.47, 0.37, -0.44, 0x111111, 0xf8fafc);
  }
  handle(g, 0xd1d5db, 1.4, 1.08);
  return g;
}
function strollerSport() {
  const g = new THREE.Group();
  bx(g, 0.62, 0.48, 0.6, 0x111827, 0, 0.88, 0);
  bx(g, 0.66, 0.08, 0.75, 0xdc2626, 0, 1.38, 0.12).rotation.x = 0.25;
  bx(g, 0.66, 0.4, 0.08, 0xdc2626, 0, 1.18, 0.45);
  baby(g, 1.18, -0.05, 0x60a5fa);
  for (const s of [-1, 1]) {
    bx(g, 0.05, 0.05, 1.3, 0xdc2626, s * 0.32, 0.6, 0.1).rotation.x = 0.35;
    wheel(g, 0.19, 0.1, s * 0.33, 0.19, -0.5, 0x111111, 0xdc2626);
    wheel(g, 0.21, 0.1, s * 0.34, 0.21, 0.55, 0x111111, 0xdc2626);
  }
  bx(g, 0.5, 0.05, 0.25, 0x111827, 0, 0.45, -0.45);
  handle(g, 0xdc2626, 1.4, 1.08);
  return g;
}
function jogger() {
  const g = new THREE.Group();
  bx(g, 0.64, 0.5, 0.6, 0x374151, 0, 0.85, 0.1);
  bx(g, 0.7, 0.08, 0.8, 0x84cc16, 0, 1.36, 0.2).rotation.x = 0.2;
  bx(g, 0.7, 0.42, 0.08, 0x65a30d, 0, 1.15, 0.55);
  baby(g, 1.15, 0.02, 0xfacc15);
  bx(g, 0.06, 0.06, 1.1, 0x84cc16, 0, 0.45, -0.4).rotation.x = -0.25;
  wheel(g, 0.29, 0.08, 0, 0.29, -0.9, 0x111111, 0x84cc16);
  for (const s of [-1, 1]) {
    bx(g, 0.05, 0.05, 1.2, 0x84cc16, s * 0.36, 0.65, 0.2).rotation.x = 0.3;
    wheel(g, 0.35, 0.08, s * 0.44, 0.35, 0.4, 0x111111, 0x84cc16);
  }
  handle(g, 0x84cc16, 1.4, 1.08);
  return g;
}
const PERSONS = {
  nonna: { skin: 0xf0c8a0, shirt: 0x15803d, pants: 0xd6b4a0, hair: 0xe5e7eb, style: "bun", dress: 0x7f1d1d, shoes: 0x3f2a1d },
  mamma: { skin: 0xf1c27d, shirt: 0xec4899, pants: 0x111827, hair: 0x7c2d12, style: "pony", shoes: 0xffffff },
  papa: { skin: 0xe0ac69, shirt: 0x2563eb, pants: 0x0f172a, hair: 0x1f2937, style: "cap", cap: 0xef4444, shoes: 0xffffff },
};
const STROLLERS = { nonna: pramVintage, mamma: strollerSport, papa: jogger };

export function makePlayer(kind) {
  const g = new THREE.Group();
  const s = STROLLERS[kind]();
  s.position.z = -0.75;
  g.add(s);
  const p = makePerson(PERSONS[kind]);
  p.position.z = 0.9;
  p.userData.arms.forEach((a) => (a.rotation.x = 1.1));
  if (kind === "mamma") {
    bx(p, 0.3, 0.07, 0.04, 0x111111, 0, 1.8, -0.18);
  }
  if (kind === "nonna") {
    bx(p, 0.3, 0.05, 0.03, 0xfbbf24, 0, 1.8, -0.18);
  }
  g.add(p);
  bake(s);
  bakeAnimated(p);
  const shield = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7, 1), new THREE.MeshBasicMaterial({ color: 0xfbbf24, wireframe: true, transparent: true, opacity: 0.7 }));
  shield.position.y = 1.1;
  shield.visible = false;
  g.add(shield);
  g.userData = { person: p, stroller: s, shield };
  return g;
}

// ---------- VEHICLES ----------
export const CAR_COLORS = [0xef4444, 0x2563eb, 0xf97316, 0x22c55e, 0x14b8a6, 0xfacc15, 0xffffff, 0x7c3aed, 0x0f172a];
export function makeCar(color) {
  const g = new THREE.Group();
  bx(g, 1.9, 0.62, 4.0, color, 0, 0.62, 0);
  bx(g, 1.7, 0.5, 2.0, 0x1e293b, 0, 1.17, 0.25);
  bx(g, 1.74, 0.1, 1.8, color, 0, 1.46, 0.25);
  bx(g, 0.3, 0.05, 2.0, 0xffffff, -0.4, 0.94, -0.4);
  bx(g, 0.3, 0.05, 2.0, 0xffffff, 0.4, 0.94, -0.4);
  bx(g, 0.4, 0.2, 0.05, 0xfef9c3, -0.6, 0.65, -2.01);
  bx(g, 0.4, 0.2, 0.05, 0xfef9c3, 0.6, 0.65, -2.01);
  bx(g, 0.4, 0.2, 0.05, 0xdc2626, -0.6, 0.7, 2.01);
  bx(g, 0.4, 0.2, 0.05, 0xdc2626, 0.6, 0.7, 2.01);
  for (const s of [-1, 1]) for (const z of [-1.3, 1.3]) wheel(g, 0.36, 0.28, s * 0.92, 0.36, z);
  return bake(g);
}
function van(rng) {
  const g = new THREE.Group();
  const c = rng() < 0.5 ? 0xf8fafc : 0xfacc15;
  bx(g, 2.1, 2.1, 3.6, c, 0, 1.4, 0.6);
  bx(g, 2.0, 1.5, 1.4, c, 0, 1.1, -1.9);
  bx(g, 1.9, 0.6, 0.05, 0x1e293b, 0, 1.45, -2.61);
  bx(g, 0.05, 0.6, 3.0, 0x0ea5e9, 1.06, 1.6, 0.6);
  bx(g, 0.05, 0.6, 3.0, 0x0ea5e9, -1.06, 1.6, 0.6);
  for (const s of [-1, 1]) for (const z of [-1.8, 1.5]) wheel(g, 0.4, 0.3, s * 1.0, 0.4, z);
  return g;
}

// ---------- PROPS ----------
function crate(rng) {
  const g = new THREE.Group();
  bx(g, 0.8, 0.55, 0.8, 0xb45309, 0, 0.28, 0);
  bx(g, 0.84, 0.08, 0.84, 0x78350f, 0, 0.45, 0);
  const f = rnd(rng, [0xf97316, 0xef4444, 0x84cc16, 0xfacc15]);
  for (let i = 0; i < 4; i++) bx(g, 0.28, 0.22, 0.28, f, (i % 2 ? 0.17 : -0.17), 0.65, i < 2 ? 0.17 : -0.17);
  return g;
}
function stall(rng) {
  const g = new THREE.Group();
  bx(g, 1.4, 0.85, 2.8, 0xa16207, 0, 0.43, 0);
  const fruits = [0xef4444, 0xf97316, 0x84cc16, 0xfacc15, 0x7c3aed, 0x16a34a];
  for (let i = 0; i < 6; i++) bx(g, 0.55, 0.22, 0.42, fruits[(i + ((rng() * 6) | 0)) % 6], (i % 2 ? 0.3 : -0.3), 0.96, -1.0 + Math.floor(i / 2) * 0.95);
  for (const x of [-0.7, 0.7]) for (const z of [-1.4, 1.4]) bx(g, 0.07, 2.4, 0.07, 0x6b7280, x, 1.2, z);
  const aw = rnd(rng, [["#dc2626", "#ffffff"], ["#2563eb", "#ffffff"], ["#16a34a", "#fef08a"], ["#f97316", "#ffffff"]]);
  const a = bx(g, 1.9, 0.08, 3.2, tmat(TX.stripeTex(aw[0], aw[1], 10)), 0, 2.45, 0);
  a.rotation.z = 0.18;
  bx(g, 0.06, 0.45, 2.0, tmat(TX.textTex("FRUTTA FRESCA", "#fef9c3", "#b91c1c", "#b91c1c")), 0.78, 2.05, 0);
  return g;
}
function cone() {
  const g = new THREE.Group();
  bx(g, 0.5, 0.06, 0.5, 0x111827, 0, 0.03, 0);
  cy(g, 0.06, 0.26, 0.75, 6, 0xf97316, 0, 0.42, 0);
  cy(g, 0.15, 0.19, 0.13, 6, 0xffffff, 0, 0.45, 0);
  return g;
}
function barrier() {
  const g = new THREE.Group();
  const t = tmat(TX.diagTex("#ffffff", "#f97316", "bar"));
  bx(g, 2.0, 0.32, 0.08, t, 0, 0.85, 0);
  bx(g, 2.0, 0.32, 0.08, t, 0, 0.42, 0);
  for (const x of [-0.85, 0.85]) {
    bx(g, 0.08, 1.05, 0.08, 0x9ca3af, x, 0.52, 0);
    bx(g, 0.1, 0.06, 0.6, 0x9ca3af, x, 0.03, 0);
  }
  bx(g, 0.18, 0.18, 0.12, 0xfacc15, -0.85, 1.1, 0);
  return g;
}
function lavori() {
  const g = new THREE.Group();
  bx(g, 0.08, 1.8, 0.08, 0x6b7280, 0, 0.9, 0);
  bx(g, 1.8, 0.5, 0.06, tmat(TX.textTex("LAVORI IN CORSO", "#fbbf24", "#111")), 0, 1.5, 0);
  const tri = cy(g, 0.55, 0.55, 0.06, 3, 0xdc2626, 0, 2.3, 0);
  tri.rotation.x = Math.PI / 2;
  const inner = cy(g, 0.38, 0.38, 0.08, 3, 0xffffff, 0, 2.28, 0);
  inner.rotation.x = Math.PI / 2;
  return g;
}
function pothole() {
  const g = new THREE.Group();
  const r = new THREE.Mesh(new THREE.CircleGeometry(1.0, 7), mat(0x52525b));
  r.rotation.x = -Math.PI / 2;
  r.position.y = 0.015;
  const h = new THREE.Mesh(new THREE.CircleGeometry(0.75, 6), mat(0x0a0a0a));
  h.rotation.x = -Math.PI / 2;
  h.position.y = 0.025;
  r.receiveShadow = h.receiveShadow = true;
  g.add(r, h);
  return g;
}
let rampGeo = null;
function ramp() {
  if (!rampGeo) {
    rampGeo = new THREE.BoxGeometry(2.8, 0.9, 3.2).translate(0, 0.45, 0);
    const p = rampGeo.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0 && p.getY(i) > 0.5) p.setY(i, 0.02);
    rampGeo.computeVertexNormals();
  }
  const m = new THREE.Mesh(rampGeo, tmat(TX.diagTex("#facc15", "#111111", "ramp")));
  m.castShadow = m.receiveShadow = true;
  const g = new THREE.Group();
  g.add(m);
  return g;
}
function wall() {
  const g = new THREE.Group();
  bx(g, 3.2, 0.9, 0.45, tmat(TX.brickTex()), 0, 0.45, 0);
  bx(g, 3.3, 0.1, 0.55, 0xd6d3d1, 0, 0.95, 0);
  return g;
}
function bin() {
  const g = new THREE.Group();
  cy(g, 0.35, 0.3, 1.0, 7, 0x15803d, 0, 0.5, 0);
  cy(g, 0.38, 0.38, 0.08, 7, 0x14532d, 0, 1.04, 0);
  return g;
}
function ball(rng) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 0), mat(rnd(rng, [0xef4444, 0x2563eb, 0xfacc15])));
  b.position.y = 0.4;
  b.castShadow = true;
  g.add(b);
  bx(g, 0.5, 0.08, 0.82, 0xffffff, 0, 0.42, 0);
  return g;
}
export function palm(rng = Math.random) {
  const g = new THREE.Group();
  let x = 0;
  const lean = (rng() - 0.5) * 0.12;
  for (let i = 0; i < 6; i++) {
    bx(g, 0.38 - i * 0.03, 1.0, 0.38 - i * 0.03, i % 2 ? 0x92400e : 0xa16207, x, 0.5 + i * 0.95, 0);
    x += lean;
  }
  const top = 6.1;
  for (let i = 0; i < 7; i++) {
    const lg = new THREE.Group();
    lg.position.set(x, top, 0);
    lg.rotation.y = (i / 7) * Math.PI * 2 + rng();
    const leaf = bx(lg, 0.5, 0.06, 2.4, i % 2 ? 0x16a34a : 0x22c55e, 0, -0.3, -1.1);
    leaf.rotation.x = 0.35;
    g.add(lg);
  }
  bx(g, 0.22, 0.22, 0.22, 0x78350f, x + 0.15, top - 0.2, 0.1);
  return g;
}
export function tree(rng = Math.random) {
  const g = new THREE.Group();
  bx(g, 0.35, 2, 0.35, 0x78350f, 0, 1, 0);
  const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5 + rng() * 0.5, 0), mat(rnd(rng, [0x15803d, 0x16a34a, 0x166534])));
  c.position.y = 3.2;
  c.castShadow = true;
  g.add(c);
  return g;
}
export function lamp() {
  const g = new THREE.Group();
  bx(g, 0.14, 4.6, 0.14, 0x1f2937, 0, 2.3, 0);
  bx(g, 1.0, 0.1, 0.1, 0x1f2937, 0.45, 4.55, 0);
  bx(g, 0.35, 0.18, 0.3, 0xfef9c3, 0.9, 4.45, 0);
  return g;
}
export function beachUmbrella(rng) {
  const g = new THREE.Group();
  cy(g, 0.05, 0.05, 2.4, 5, 0xf8fafc, 0, 1.2, 0);
  const c = rnd(rng, [["#ef4444", "#ffffff"], ["#2563eb", "#facc15"], ["#16a34a", "#ffffff"], ["#f97316", "#0ea5e9"]]);
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.6, 8), tmat(TX.stripeTex(c[0], c[1], 8)));
  top.position.y = 2.5;
  top.castShadow = true;
  g.add(top);
  bx(g, 0.8, 0.05, 1.8, rnd(rng, [0xfde047, 0x38bdf8, 0xf472b6]), 0.9, 0.05, 0.4);
  return g;
}

export const OBS = {
  crate: { make: crate, hw: 0.45, hd: 0.45, h: 0.8, kind: "small" },
  cone: { make: cone, hw: 0.3, hd: 0.3, h: 0.8, kind: "small" },
  barrier: { make: barrier, hw: 1.0, hd: 0.3, h: 1.1, kind: "small" },
  bin: { make: bin, hw: 0.38, hd: 0.38, h: 1.1, kind: "small" },
  ball: { make: ball, hw: 0.4, hd: 0.4, h: 0.8, kind: "small" },
  lavori: { make: lavori, hw: 0.9, hd: 0.2, h: 2.6, kind: "small" },
  stall: { make: stall, hw: 0.75, hd: 1.45, h: 2.6, kind: "big" },
  van: { make: van, hw: 1.05, hd: 2.6, h: 2.5, kind: "big" },
  wall: { make: wall, hw: 1.6, hd: 0.25, h: 0.9, kind: "big" },
  palm: { make: palm, hw: 0.35, hd: 0.35, h: 7, kind: "big" },
  person: { make: pedestrian, hw: 0.35, hd: 0.3, h: 2.0, kind: "big" },
  elder: { make: elder, hw: 0.45, hd: 0.3, h: 2.0, kind: "big" },
  tourist: { make: tourist, hw: 0.45, hd: 0.35, h: 2.0, kind: "big" },
  dog: { make: dog, hw: 0.3, hd: 0.55, h: 1.0, kind: "big" },
  pothole: { make: pothole, hw: 0.85, hd: 0.85, h: 0, kind: "pothole" },
  ramp: { make: ramp, hw: 1.4, hd: 1.6, h: 0, kind: "ramp" },
};


// ---------- NEW PROPS ----------
const DARK_SKINS = [0x5c3a21, 0x4a2c17, 0x3b2414, 0x6b4423];
function vendor(rng) {
  const g = makePerson({ skin: rnd(rng, DARK_SKINS), shirt: rnd(rng, [0xf97316, 0x16a34a, 0xfacc15, 0x2563eb, 0xdc2626]), pants: rnd(rng, [0x1f2937, 0x374151, 0x1e3a8a]), hair: 0x111111, style: rnd(rng, ["short", "bald", "cap"]), cap: rnd(rng, [0xfacc15, 0x16a34a, 0xdc2626]) });
  bx(g, 0.5, 0.6, 0.06, 0xf8fafc, 0, 1.1, -0.19);
  g.userData.arms[0].rotation.x = 0.6;
  return g;
}
function grill() {
  const g = new THREE.Group();
  for (const x of [-0.75, 0.75]) for (const z of [-0.2, 0.2]) bx(g, 0.06, 0.8, 0.06, 0x374151, x, 0.4, z);
  bx(g, 1.7, 0.28, 0.5, 0x1f2937, 0, 0.92, 0);
  bx(g, 1.55, 0.06, 0.38, mat(0xf97316, 0xb91c1c), 0, 1.06, 0);
  for (let i = 0; i < 9; i++) {
    bx(g, 0.03, 0.03, 0.75, 0xfde68a, -0.68 + i * 0.17, 1.13, 0);
    for (let k = 0; k < 3; k++) bx(g, 0.07, 0.07, 0.08, 0x7c2d12, -0.68 + i * 0.17, 1.15, -0.12 + k * 0.12);
  }
  bx(g, 0.5, 0.5, 0.06, 0x92400e, 0.95, 1.0, 0).rotation.y = 0.3;
  return g;
}
export function smoke() {
  const g = new THREE.Group();
  const m = new THREE.MeshLambertMaterial({ color: 0xd1d5db, transparent: true, opacity: 0.6, flatShading: true });
  for (let i = 0; i < 7; i++) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), m);
    c.userData.t = i / 7;
    g.add(c);
  }
  return g;
}
export function animateSmoke(g, dt) {
  for (const c of g.children) {
    c.userData.t = (c.userData.t + dt * 0.45) % 1;
    const t = c.userData.t;
    c.position.set(Math.sin(t * 9 + c.id) * 0.3 + t * 0.6, 1.2 + t * 3.2, Math.cos(t * 7 + c.id) * 0.2);
    c.scale.setScalar(0.6 + t * 2.2);
    c.rotation.y = t * 4;
  }
}
export function bench() {
  const g = new THREE.Group();
  for (const x of [-0.8, 0.8]) bx(g, 0.1, 0.45, 0.5, 0x1f2937, x, 0.22, 0);
  for (let i = 0; i < 3; i++) bx(g, 2.0, 0.07, 0.15, 0xa16207, 0, 0.47, -0.18 + i * 0.18);
  for (let i = 0; i < 2; i++) bx(g, 2.0, 0.15, 0.06, 0x92400e, 0, 0.7 + i * 0.22, 0.26);
  return g;
}
function rider(rng, seated, helmet) {
  const p = makePerson({ skin: rnd(rng, SKINS), shirt: rnd(rng, SHIRTS), pants: rnd(rng, [0x1f2937, 0x1e40af, 0x0f172a]), hair: 0x3f2a1d, style: helmet ? "cap" : rnd(rng, ["short", "pony", "long"]), cap: helmet || 0xef4444 });
  if (seated) p.userData.legs.forEach((l) => (l.rotation.x = 1.1));
  p.userData.arms.forEach((a) => (a.rotation.x = 0.9));
  return p;
}
function bicycle(rng) {
  const g = new THREE.Group();
  const c = rnd(rng, [0xdc2626, 0x2563eb, 0x16a34a, 0xfacc15]);
  for (const z of [-0.6, 0.6]) wheel(g, 0.36, 0.05, 0, 0.36, z, 0x111111, 0xe5e7eb);
  bx(g, 0.06, 0.06, 1.1, c, 0, 0.65, 0).rotation.x = 0.15;
  bx(g, 0.06, 0.6, 0.06, c, 0, 0.6, 0.2);
  bx(g, 0.06, 0.7, 0.06, c, 0, 0.7, -0.5).rotation.x = -0.25;
  bx(g, 0.55, 0.05, 0.05, 0x111111, 0, 1.05, -0.58);
  bx(g, 0.22, 0.06, 0.3, 0x111111, 0, 0.92, 0.22);
  const r = rider(rng, true);
  r.position.set(0, 0.05, 0.25);
  r.scale.setScalar(0.92);
  g.add(r);
  return g;
}
function monopattino(rng) {
  const g = new THREE.Group();
  bx(g, 0.22, 0.07, 1.0, 0x111827, 0, 0.16, 0);
  wheel(g, 0.12, 0.06, 0, 0.12, -0.45, 0x111111, 0x22c55e);
  wheel(g, 0.12, 0.06, 0, 0.12, 0.45, 0x111111, 0x22c55e);
  bx(g, 0.06, 1.1, 0.06, 0x22c55e, 0, 0.7, -0.48);
  bx(g, 0.5, 0.05, 0.05, 0x111111, 0, 1.25, -0.48);
  const r = rider(rng, false);
  r.position.set(0, 0.2, 0.1);
  r.scale.setScalar(0.92);
  g.add(r);
  return g;
}
function moto(rng) {
  const g = new THREE.Group();
  const c = rnd(rng, [0x38bdf8, 0xf8fafc, 0xef4444, 0x84cc16, 0xfacc15]);
  wheel(g, 0.26, 0.12, 0, 0.26, -0.6, 0x111111, 0x9ca3af);
  wheel(g, 0.26, 0.12, 0, 0.26, 0.55, 0x111111, 0x9ca3af);
  bx(g, 0.55, 0.45, 0.8, c, 0, 0.55, 0.35);
  bx(g, 0.5, 0.75, 0.15, c, 0, 0.75, -0.5).rotation.x = -0.2;
  bx(g, 0.35, 0.12, 0.6, 0x3f2a1d, 0, 0.84, 0.3);
  bx(g, 0.6, 0.06, 0.06, 0x111111, 0, 1.22, -0.55);
  bx(g, 0.2, 0.15, 0.06, 0xfef9c3, 0, 1.05, -0.62);
  const r = rider(rng, true, rnd(rng, [0xffffff, 0x111827, 0xdc2626]));
  r.position.set(0, 0.25, 0.25);
  r.scale.setScalar(0.92);
  g.add(r);
  return g;
}
function parkedCar(rng) {
  const g = makeCar(rnd(rng, CAR_COLORS));
  bx(g, 0.5, 0.45, 0.04, 0xdc2626, 0, 0.3, -2.6);
  return g;
}
export function posteOffice() {
  const g = makeBuilding({ w: 10, h: 8, d: 16, wall: "#facc15", style: "modern", face: -1 });
  bx(g, 0.3, 1.4, 12, tmat(TX.textTex("POSTE ITALIANE", "#1d4ed8", "#facc15", "#facc15")), -5.2, 6.4, 0);
  bx(g, 0.2, 0.5, 16, 0x1d4ed8, -5.05, 5.3, 0);
  bx(g, 0.2, 3.2, 3.4, 0x1e3a8a, -5.05, 1.6, 0);
  bx(g, 0.22, 2.8, 2.8, 0x93c5fd, -5.1, 1.4, 0);
  return g;
}
export function posteCounter() {
  const g = new THREE.Group();
  bx(g, 1.0, 1.1, 2.4, 0xfacc15, 0, 0.55, 0);
  bx(g, 1.15, 0.1, 2.6, 0x1d4ed8, 0, 1.15, 0);
  bx(g, 0.08, 0.5, 1.8, tmat(TX.textTex("POSTE", "#facc15", "#1d4ed8", "#1d4ed8")), -0.55, 0.65, 0);
  for (const z of [-1.1, 1.1]) bx(g, 0.08, 1.3, 0.08, 0x1d4ed8, 0.3, 1.8, z);
  bx(g, 0.9, 0.08, 2.6, 0x1d4ed8, 0.25, 2.45, 0);
  return g;
}
export function retroBar() {
  const g = new THREE.Group();
  bx(g, 1.1, 1.15, 3.4, 0x92400e, 0, 0.58, 0);
  for (let i = 0; i < 5; i++) bx(g, 0.04, 1.0, 0.1, 0x78350f, -0.56, 0.55, -1.4 + i * 0.7);
  bx(g, 1.4, 0.1, 3.7, 0x78350f, -0.1, 1.2, 0);
  for (let i = 0; i < 5; i++) bx(g, 0.1, 0.32, 0.1, rnd(Math.random, [0x16a34a, 0xdc2626, 0xfacc15]), 0.1, 1.42, -1.2 + i * 0.6);
  for (const z of [-1.7, 1.7]) bx(g, 0.12, 2.8, 0.12, 0x78350f, 0.5, 1.4, z);
  bx(g, 2.0, 0.12, 4.2, tmat(TX.stripeTex("#dc2626", "#ffffff", 12)), 0, 2.85, 0).rotation.z = 0.15;
  bx(g, 0.1, 0.8, 2.2, tmat(TX.textTex("BAR", "#facc15", "#7c2d12", "#7c2d12")), -0.75, 3.4, 0);
  bx(g, 2.2, 0.8, 0.1, tmat(TX.textTex("BAR", "#facc15", "#7c2d12", "#7c2d12")), -0.2, 3.4, 1.9);
  for (const z of [-1, 0, 1]) {
    cy(g, 0.05, 0.05, 0.8, 5, 0x9ca3af, -1.0, 0.4, z);
    cy(g, 0.22, 0.22, 0.08, 8, 0xdc2626, -1.0, 0.82, z);
  }
  return g;
}
export function mallFacade(w = 34) {
  const g = new THREE.Group();
  bx(g, w, 12, 18, 0xe9d5b5, 0, 6, -9);
  bx(g, w + 0.6, 0.8, 18.6, 0xc2410c, 0, 12.4, -9);
  const n = 7, sp = w / n;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + sp * (i + 0.5);
    bx(g, sp * 0.6, 4.6, 0.3, 0x3f2a1d, x, 2.3, 0.05);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(sp * 0.33, 0.35, 5, 10, Math.PI), mat(0xc2410c));
    arch.position.set(x, 4.6, 0.25);
    arch.castShadow = true;
    g.add(arch);
    bx(g, sp * 0.62, sp * 0.3, 0.2, 0x3f2a1d, x, 4.6 + sp * 0.12, 0.08);
  }
  for (let i = 0; i <= n; i++) bx(g, 0.7, 6.5, 0.6, 0xc2410c, -w / 2 + sp * i, 3.25, 0.3);
  bx(g, 16, 2.6, 0.4, tmat(TX.textTex("PORTO ALLEGRO", "#c2410c", "#fef3c7", "#fef3c7")), 0, 9.2, 0.25);
  return g;
}
export function asilo() {
  const g = makeBuilding({ w: 14, h: 9, d: 22, wall: "#fef3c7", style: "shutter", roof: "flat", face: -1 });
  bx(g, 11, 2.4, 0.4, tmat(TX.textTex("ASILO NIDO", "#ec4899", "#ffffff", "#facc15")), -1, 11, 11.2);
  [0xef4444, 0xfacc15, 0x22c55e, 0x3b82f6].forEach((c, i) => bx(g, 14.2, 0.6, 0.3, c, 0, 1 + i * 2, 11.1));
  const cols = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x3b82f6, 0xa855f7];
  cols.forEach((c, i) => bx(g, 0.25, 0.4, 22, c, -7.1, 0.3 + i * 0.4, 0));
  bx(g, 0.3, 1.5, 12, tmat(TX.textTex("ASILO NIDO", "#ec4899", "#ffffff", "#facc15")), -7.3, 7.6, 0);
  return g;
}
export function rainbowGate(width) {
  const g = new THREE.Group();
  const cols = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x3b82f6, 0xa855f7];
  cols.forEach((c, i) => {
    const a = new THREE.Mesh(new THREE.TorusGeometry(width / 2 - i * 0.3, 0.16, 4, 14, Math.PI), mat(c));
    a.castShadow = true;
    g.add(a);
  });
  return g;
}

Object.assign(OBS, {
  shopper: { make: shopper, hw: 0.5, hd: 0.3, h: 2.0, kind: "big" },
  vendor: { make: vendor, hw: 0.4, hd: 0.3, h: 2.0, kind: "big" },
  grill: { make: grill, hw: 0.9, hd: 0.3, h: 1.25, kind: "big" },
  parkedcar: { make: parkedCar, hw: 1.5, hd: 2.1, h: 1.5, kind: "big" },
  bicycle: { make: bicycle, hw: 0.35, hd: 0.8, h: 2.0, kind: "big" },
  monopattino: { make: monopattino, hw: 0.3, hd: 0.55, h: 2.0, kind: "big" },
  moto: { make: moto, hw: 0.4, hd: 0.85, h: 2.0, kind: "big" },
});

export function makePalazzina({ w, h, d, face = 1 }) {
  const g = makeBuilding({ w, h, d, wall: "#f3ead3", style: "cream", roof: "flat", balcony: true, face });
  const fx = face * (w / 2 - 1);
  for (const z of [-d / 2 + 1, d / 2 - 1]) {
    bx(g, 1.8, 2.2, 1.8, 0xf3ead3, fx, h + 1.1, z);
    const c = new THREE.Mesh(new THREE.ConeGeometry(1.45, 3.4, 4).rotateY(Math.PI / 4), mat(0x3f3f46));
    c.position.set(fx, h + 3.9, z);
    c.castShadow = true;
    g.add(c);
  }
  bx(g, 0.3, 0.5, d + 0.2, 0xd6c7a1, face * (w / 2 + 0.05), 3.0, 0);
  return g;
}
export function makeMuralBuilding({ w, d, face = 1, seed = 0 }) {
  const g = new THREE.Group();
  const front = face * (w / 2);
  const mural = new THREE.Mesh(uvBox(w, 7, d, 7), tmat(TX.muralTex(seed % 3)));
  mural.position.y = 3.5;
  const ribbon = new THREE.Mesh(uvBox(w, 1.8, d, 1.8), tmat(TX.ribbonTex()));
  ribbon.position.y = 7.9;
  const top = new THREE.Mesh(BOX, mat(0xf5e9d0));
  top.scale.set(w, 3, d);
  top.position.y = 10.3;
  for (const m of [mural, ribbon, top]) { m.castShadow = m.receiveShadow = true; g.add(m); }
  for (let z = -d / 2 + 2; z < d / 2 - 1; z += 4) bx(g, 0.2, 3, 1.2, 0xf97316, front + face * 0.1, 10.3, z);
  bx(g, w + 0.4, 0.4, d + 0.4, 0xea580c, 0, 11.95, 0);
  bx(g, 0.25, 0.25, d + 0.2, 0xfef3c7, front + face * 0.12, 7.0, 0);
  return g;
}
export function hedge(len) {
  const g = new THREE.Group();
  bx(g, 0.9, 1.1, len, 0x166534, 0, 0.55, 0);
  bx(g, 0.95, 0.25, len, 0x15803d, 0, 1.2, 0);
  return g;
}

export function decoWall(len) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(uvBox(0.35, 1.3, len, 1.3), tmat(TX.decoWallTex()));
  m.position.y = 0.65;
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  for (let z = -len / 2; z <= len / 2; z += 5) bx(g, 0.55, 1.6, 0.55, 0xe7dcc0, 0, 0.8, z);
  return g;
}

function lattice(g, w, h, y0, color, brace = 3) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, 0.5, h, 0.5, color, sx * w / 2, y0 + h / 2, sz * w / 2);
  const diag = Math.hypot(w, brace), ang = Math.atan2(brace, w);
  for (let y = y0; y < y0 + h - 0.5; y += brace) {
    for (const sz of [-1, 1]) bx(g, diag, 0.32, 0.32, color, 0, y + brace / 2, sz * w / 2).rotation.z = ((y / brace) % 2 ? 1 : -1) * ang;
    for (const sx of [-1, 1]) bx(g, 0.32, 0.32, diag, color, sx * w / 2, y + brace / 2, 0).rotation.x = ((y / brace) % 2 ? 1 : -1) * ang;
  }
}
export function towerCrane(rng) {
  const g = new THREE.Group();
  const H = 38 + rng() * 22, jib = 26 + rng() * 14, yel = 0xfacc15;
  lattice(g, 2, H, 0, yel);
  bx(g, 3, 2.4, 3, 0xdc2626, 0, H + 1.2, 0);
  bx(g, 2.6, 1.2, 0.1, 0x7dd3fc, 0, H + 1.5, 1.52);
  const top = H + 2.4;
  for (const [len, dir] of [[jib, 1], [jib * 0.35, -1]]) {
    for (const sz of [-0.7, 0.7]) bx(g, len, 0.3, 0.3, yel, dir * len / 2, top + 0.3, sz);
    bx(g, len, 0.3, 0.3, yel, dir * len / 2, top + 1.6, 0);
    for (let x = 0; x < len; x += 2.5) bx(g, 0.18, 1.5, 0.18, yel, dir * x, top + 0.95, 0).rotation.z = 0.6;
  }
  bx(g, 3.2, 2.2, 1.8, 0x6b7280, -jib * 0.3, top - 0.8, 0);
  bx(g, 1.2, 6, 1.2, yel, 0, top + 3, 0);
  for (const [x, l] of [[jib * 0.45, jib * 0.9], [-jib * 0.17, jib * 0.36]]) {
    const t = bx(g, l, 0.08, 0.08, 0x111827, x / 2, top + 3.6, 0);
    t.rotation.z = Math.atan2(-4.2, x) * (x > 0 ? 1 : 1) + (x > 0 ? 0 : Math.PI);
    t.scale.x = Math.hypot(x, 4.2);
  }
  const hx = jib * (0.4 + rng() * 0.45), drop = 8 + rng() * 14;
  bx(g, 0.08, drop, 0.08, 0x111827, hx, top - drop / 2, 0);
  bx(g, 0.6, 0.6, 0.6, 0xdc2626, hx, top - drop, 0);
  bx(g, 1.8, 0.4, 1.8, 0x9ca3af, hx, top - drop - 0.6, 0);
  return g;
}
export function antennaTower(rng) {
  const g = new THREE.Group();
  const seg = 4 + Math.floor(rng() * 3);
  let w = 3.2, y = 0;
  for (let i = 0; i < seg; i++) {
    lattice(g, w, 5, y, i % 2 ? 0xf8fafc : 0xdc2626, 2.5);
    y += 5;
    w *= 0.82;
  }
  bx(g, 0.3, 6, 0.3, 0xdc2626, 0, y + 3, 0);
  bx(g, 0.6, 0.6, 0.6, 0xef4444, 0, y + 6.2, 0);
  for (let k = 0; k < 3; k++) {
    const yy = y - 3 - k * 5;
    for (let a = 0; a < 3; a++) {
      const d = cy(g, 0.9, 0.9, 0.25, 8, 0xe5e7eb, Math.cos(a * 2.1 + k) * (w + 0.6), yy, Math.sin(a * 2.1 + k) * (w + 0.6));
      d.rotation.z = Math.PI / 2;
      d.rotation.y = -(a * 2.1 + k);
    }
    for (const sx of [-1, 1]) bx(g, 0.25, 1.8, 0.5, 0xf8fafc, sx * (w * 0.7 + 0.4), yy + 2, 0);
  }
  return g;
}

export function grandHotel() {
  const g = new THREE.Group();
  const fac = new THREE.MeshLambertMaterial({ map: TX.facadeTex("#f8fafc", "hotel") });
  const rails = [];
  let w = 84, d = 34, y = 0;
  for (let i = 0; i < 11; i++) {
    const h = i === 0 ? 5 : 3.2;
    const m = new THREE.Mesh(uvBox(w, h, d, 3.2), fac);
    m.position.y = y + h / 2;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    rails.push(new THREE.BoxGeometry(w + 0.6, 0.35, 1.6).translate(0, y + h, d / 2 + 0.6));
    rails.push(new THREE.BoxGeometry(w + 0.6, 0.9, 0.25).translate(0, y + h + 0.5, d / 2 + 1.3));
    y += h;
    w -= i < 6 ? 3 : 6;
    d -= 1.6;
  }
  const r = new THREE.Mesh(mergeGeometries(rails), mat(0xffffff));
  r.castShadow = true;
  g.add(r);
  bx(g, w + 4, 0.6, d + 2, 0xe2e8f0, 0, y + 0.3, 0);
  for (const x of [-12, 12]) bx(g, 0.5, 3, 0.5, 0x94a3b8, x, y + 1.8, d / 2 - 1);
  bx(g, 34, 5.5, 0.6, tmat(TX.textTex("GRAND HOTEL", "#f8fafc", "#1e3a8a", "#1e3a8a")), 0, y + 5.5, d / 2 - 1);
  bx(g, 0.4, 7, 0.4, 0x94a3b8, -12, y + 3.5, 0);
  return g;
}

// ---------- BUILDINGS ----------
export function uvBox(w, h, d, unit) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++)
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v;
      uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(dims[f][0] / unit)), uv.getY(i) * Math.max(1, Math.round(dims[f][1] / unit)));
    }
  return g;
}
const facadeMats = new Map();
function facadeMat(wall, style) {
  const k = wall + style;
  if (!facadeMats.has(k)) {
    facadeMats.set(k, new THREE.MeshLambertMaterial({ map: TX.facadeTex(wall, style) }));
  }
  return facadeMats.get(k);
}
export function makeBuilding({ w, h, d, wall, style = "shutter", roof = "flat", balcony = false, face = 1, awning = null }) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(uvBox(w, h, d, 3.2), facadeMat(wall, style));
  body.position.y = h / 2;
  body.castShadow = body.receiveShadow = true;
  g.add(body);
  if (roof === "tile") {
    const r = new THREE.Mesh(new THREE.ConeGeometry(0.7071, 1, 4).rotateY(Math.PI / 4), mat(0xc2410c));
    r.scale.set(w + 0.8, 2.4, d + 0.8);
    r.position.y = h + 1.2;
    r.castShadow = true;
    g.add(r);
  } else {
    bx(g, w + 0.3, 0.5, d + 0.3, 0xe2e8f0, 0, h + 0.25, 0);
  }
  if (balcony) {
    const parts = [];
    for (let y = 3.2; y < h - 1; y += 3.2) {
      parts.push(new THREE.BoxGeometry(0.9, 0.14, d * 0.92).translate(face * (w / 2 + 0.45), y - 0.1, 0));
      parts.push(new THREE.BoxGeometry(0.08, 0.7, d * 0.92).translate(face * (w / 2 + 0.88), y + 0.25, 0));
    }
    if (parts.length) {
      const b = new THREE.Mesh(mergeGeometries(parts), mat(0xf8fafc));
      b.castShadow = true;
      g.add(b);
    }
  }
  if (awning) bx(g, 1.0, 0.1, d * 0.8, tmat(TX.stripeTex(awning[0], awning[1], 12)), face * (w / 2 + 0.5), 3.0, 0).rotation.z = -face * 0.25;
  return g;
}

export function makeBanner(text, x0, x1, bg = "#dc2626", fg = "#ffffff") {
  const g = new THREE.Group();
  const w = x1 - x0;
  bx(g, 0.4, 6, 0.4, 0xf8fafc, x0, 3, 0);
  bx(g, 0.4, 6, 0.4, 0xf8fafc, x1, 3, 0);
  bx(g, w, 1.6, 0.2, tmat(TX.textTex(text, bg, fg, "#ffffff")), (x0 + x1) / 2, 5.4, 0);
  return g;
}

export function makeSign(text, bg, fg, w = 3, h = 0.8) {
  const g = new THREE.Group();
  bx(g, 0.1, 2.6, 0.1, 0x334155, 0, 1.3, 0);
  bx(g, w, h, 0.08, tmat(TX.textTex(text, bg, fg, "#ffffff")), 0, 2.6, 0);
  return g;
}

// ---------- POWER-UPS ----------
export function makePowerup(type) {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  g.add(inner);
  if (type === "biberon") {
    cy(inner, 0.28, 0.28, 0.8, 8, mat(0x7dd3fc, 0x0369a1), 0, 0, 0);
    cy(inner, 0.3, 0.3, 0.14, 8, mat(0xf97316, 0x7c2d12), 0, 0.45, 0);
    cy(inner, 0.05, 0.16, 0.3, 6, mat(0xfde68a, 0x92400e), 0, 0.66, 0);
    cy(inner, 0.29, 0.29, 0.12, 8, mat(0xffffff, 0x334155), 0, -0.1, 0);
  } else if (type === "ciuccio") {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 6, 12), mat(0xfbbf24, 0x92400e));
    ring.position.y = 0.3;
    inner.add(ring);
    cy(inner, 0.45, 0.45, 0.1, 10, mat(0xfacc15, 0xa16207), 0, 0, 0).rotation.x = Math.PI / 2;
    cy(inner, 0.12, 0.16, 0.35, 6, mat(0xfef3c7, 0x92400e), 0, -0.05, 0.22).rotation.x = Math.PI / 2;
  } else {
    for (let i = -1; i <= 1; i++) {
      const sk = new THREE.Group();
      sk.rotation.z = i * 0.35;
      cy(sk, 0.03, 0.03, 1.3, 4, 0xfde68a, 0, 0, 0);
      for (let k = 0; k < 4; k++) bx(sk, 0.16, 0.14, 0.16, mat(k % 2 ? 0x9a3412 : 0x7c2d12, 0x431407), 0, 0.1 + k * 0.15, 0);
      inner.add(sk);
    }
  }
  const color = { biberon: 0x38bdf8, ciuccio: 0xfbbf24, arrosticini: 0xf97316 }[type];
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 12), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.65, side: THREE.DoubleSide }));
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = -1.0;
  g.add(halo);
  g.userData.inner = inner;
  return g;
}
