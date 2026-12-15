import * as THREE from "three";
import * as TX from "./textures";
import * as MD from "./models";

export const ZH = { road: 0, side: 0.3, median: 0.35, promenade: 0.3, beach: 0.3 };

export function buildWorld(scene, L, diff, rng) {
  const len = L.length;
  const zStart = 50, zEnd = -(len + 140);
  const total = zStart - zEnd, cz = (zStart + zEnd) / 2;
  const R = (a, b) => a + rng() * (b - a);
  const pick = (arr) => arr[(rng() * arr.length) | 0];
  const W = { len, obstacles: [], powerups: [], blocks: [], animated: [], bounds: L.bounds, lanes: L.lanes };
  diff = { ...diff, dens: diff.dens * (L.dens ?? 1) };
  W.heightAt = (x) => {
    for (const zn of L.zones) if (x >= zn.x0 && x < zn.x1) return ZH[zn.type];
    return 0.3;
  };
  W.zoneAt = (x) => L.zones.find((zn) => x >= zn.x0 && x < zn.x1) || L.zones[0];
  W.laneX = (lane, z) => {
    for (const b of W.blocks) if (lane.x > b.x0 && lane.x < b.x1 && z < b.z1 + 28 && z > b.z0 - 8) return lane.alt;
    return lane.x;
  };

  const chunks = new Map();
  const put = (obj, x, y, z, rot = 0, direct = false) => {
    obj.position.set(x, y, z);
    obj.rotation.y = rot;
    if (direct) { scene.add(obj); return obj; }
    const key = Math.floor(z / 80);
    if (!chunks.has(key)) chunks.set(key, new THREE.Group());
    chunks.get(key).add(obj);
    return obj;
  };
  const add = (type, x, z, opt = {}) => {
    const def = MD.OBS[type];
    const mesh = MD.bakeAnimated(def.make(rng, opt));
    const base = W.heightAt(x);
    put(mesh, x, base, z, opt.rot || 0, true);
    const o = { type, mesh, x, z, base, hw: opt.hw ?? def.hw, hd: opt.hd ?? def.hd, h: def.h, kind: def.kind, ai: opt.ai || null, vx: opt.vx || 0, vz: opt.vz || 0, x0: opt.x0, x1: opt.x1, alive: true, phase: rng() * 6, ...(opt.extra || {}) };
    W.obstacles.push(o);
    return o;
  };
  const free = (x, z, r = 2.5) => !W.obstacles.some((o) => Math.abs(o.z - z) < o.hd + r && Math.abs(o.x - x) < o.hw + r * 0.6);
  const fixed = (mesh, x, z, hw, hd, h = 3, rot = 0) => {
    put(mesh, x, W.heightAt(x), z, rot);
    W.obstacles.push({ type: "fixed", mesh, x, z, base: W.heightAt(x), hw, hd, h, kind: "big", alive: true, fixed: true });
  };
  const ctx = { scene, L, W, R, pick, add, free, put, fixed, rng, len, diff };

  // ground
  const gx0 = L.zones[0].x0, gx1 = L.zones[L.zones.length - 1].x1;
  for (const [a, b] of [[-260, gx0], [gx1, 260]]) {
    const base = new THREE.Mesh(new THREE.PlaneGeometry(b - a, total), MD.mat(L.ground));
    base.rotation.x = -Math.PI / 2;
    base.position.set((a + b) / 2, 0.02, cz);
    base.receiveShadow = true;
    scene.add(base);
  }
  for (const zn of L.zones) {
    const w = zn.x1 - zn.x0, cx = (zn.x0 + zn.x1) / 2;
    if (zn.type === "road") {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, total), MD.mat(0x434b5c));
      m.rotation.x = -Math.PI / 2;
      m.position.set(cx, 0, cz);
      m.receiveShadow = true;
      scene.add(m);
      const white = MD.mat(0xeef2f7);
      for (const ex of [zn.x0 + 0.3, zn.x1 - 0.3]) {
        const e = new THREE.Mesh(new THREE.PlaneGeometry(0.2, total), white);
        e.rotation.x = -Math.PI / 2;
        e.position.set(ex, 0.01, cz);
        e.receiveShadow = true;
        scene.add(e);
      }
      const n = Math.floor(total / 16);
      for (const u of zn.lines || []) {
        const dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.25, 7.2).rotateX(-Math.PI / 2), white, n);
        const dm = new THREE.Matrix4();
        for (let k = 0; k < n; k++) {
          dm.makeTranslation(zn.x0 + u * w, 0.01, zStart - 4 - k * 16);
          dash.setMatrixAt(k, dm);
        }
        dash.receiveShadow = true;
        scene.add(dash);
      }
    } else {
      const h = ZH[zn.type];
      const src = zn.type === "median" ? TX.grassTex() : zn.type === "beach" ? TX.sandTex() : zn.type === "promenade" ? TX.tileTex("#e9b98f", "#c98a5e", "prom") : TX.tileTex(L.sideColor, "#a8a29e", "side" + L.id);
      const t = src.clone();
      t.needsUpdate = true;
      t.repeat.set(w / 2, total / 2);
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, total), new THREE.MeshLambertMaterial({ map: t }));
      m.position.set(cx, h / 2, cz);
      m.receiveShadow = true;
      scene.add(m);
    }
  }
  // curbs
  const curbGeo = new THREE.BoxGeometry(0.35, 1, 2);
  const m4 = new THREE.Matrix4();
  const col = new THREE.Color();
  for (let i = 0; i < L.zones.length - 1; i++) {
    const a = L.zones[i], b = L.zones[i + 1];
    const ha = ZH[a.type], hb = ZH[b.type];
    if (ha === hb) continue;
    const high = Math.max(ha, hb) + 0.06;
    const x = a.x1 + (hb > ha ? 0.175 : -0.175);
    const n = Math.floor(total / 2);
    const im = new THREE.InstancedMesh(curbGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), n);
    for (let k = 0; k < n; k++) {
      m4.makeScale(1, high, 1);
      m4.setPosition(x, high / 2, zStart - 1 - k * 2);
      im.setMatrixAt(k, m4);
      im.setColorAt(k, col.set(k % 2 ? 0xffffff : 0xdc2626));
    }
    im.receiveShadow = true;
    scene.add(im);
  }
  // start & finish lines
  const line = (z) => {
    for (const zn of L.zones) {
      if (zn.type === "beach") continue;
      const t = TX.checkerTex().clone();
      t.needsUpdate = true;
      t.repeat.set((zn.x1 - zn.x0) / 4, 1);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(zn.x1 - zn.x0, 1.6), new THREE.MeshLambertMaterial({ map: t }));
      m.rotation.x = -Math.PI / 2;
      m.position.set((zn.x0 + zn.x1) / 2, ZH[zn.type] + 0.02, z);
      scene.add(m);
    }
  };
  line(-2);
  line(-len);
  const bx0 = L.bounds[0] - 0.3, bx1 = L.bounds[1] + 0.3;
  put(MD.makeBanner("PARTENZA · " + L.start.toUpperCase(), bx0, bx1, "#16a34a"), 0, 0, -2);
  put(MD.makeBanner("ARRIVO · " + L.finish.toUpperCase(), bx0, bx1, "#dc2626"), 0, 0, -len);

  // clouds
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, fog: false });
  for (let z = zStart; z > zEnd - 200; z -= R(40, 80)) {
    const c = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(R(10, 20), R(3, 5), R(6, 10)), cloudMat);
      m.position.set(k * 7 - 7, R(-1, 1), R(-2, 2));
      c.add(m);
    }
    put(c, pick([-1, 1]) * R(30, 90), R(45, 70), z);
  }

  POP[L.id](ctx);
  W.obstacles = W.obstacles.filter((o) => {
    if (o.z < -70 || o.fixed || o.type === "palm") return true;
    scene.remove(o.mesh);
    return false;
  });
  for (const c of chunks.values()) scene.add(MD.bake(c));

  // power-ups
  const zonesOk = L.zones.filter((zn) => zn.type !== "median" && zn.type !== "beach");
  for (let z = -60; z > -(len - 30); z -= R(55, 85)) {
    for (let t = 0; t < 6; t++) {
      const zn = pick(zonesOk);
      const x = R(Math.max(zn.x0 + 0.8, L.bounds[0]), Math.min(zn.x1 - 0.8, L.bounds[1]));
      if (!free(x, z, 2)) continue;
      const r = rng();
      const type = r < 0.4 ? "biberon" : r < 0.65 ? "ciuccio" : "arrosticini";
      const mesh = MD.makePowerup(type);
      const y = W.heightAt(x) + 1.2;
      put(mesh, x, y, z, 0, true);
      W.powerups.push({ type, mesh, x, y, z, taken: false });
      break;
    }
  }
  return W;
}

function row(ctx, face, edge, z0, z1, gen) {
  let z = z0;
  while (z > z1) {
    const b = gen();
    const m = MD.makeBuilding({ ...b, face });
    ctx.put(m, edge - face * (b.w / 2), 0, z - b.d / 2);
    z -= b.d + (b.gap ?? 1);
  }
}
function lamps(ctx, x, every = 26) {
  for (let z = -10; z > -(ctx.len + 60); z -= every) ctx.put(MD.lamp(), x, ctx.W.heightAt(x), z, x < 0 ? 0 : Math.PI);
}
function walkers(ctx, type, x0, x1, z0, z1, gapA, gapB) {
  const { R, add, free } = ctx;
  for (let z = z0; z > z1; z -= R(gapA, gapB) / ctx.diff.dens) {
    const x = R(x0, x1);
    if (!free(x, z, 2)) continue;
    const dir = ctx.rng() < 0.5 ? -1 : 1;
    add(type, x, z, { ai: "walk", vz: dir * R(0.7, 1.5), rot: dir < 0 ? 0 : Math.PI });
  }
}
function scatter(ctx, types, x0, x1, z0, z1, gapA, gapB) {
  const { R, add, free, pick } = ctx;
  for (let z = z0; z > z1; z -= R(gapA, gapB) / ctx.diff.dens) {
    const x = R(x0, x1);
    if (free(x, z, 2)) add(pick(types), x, z);
  }
}

function parkFinish(ctx, x0, x1, label) {
  const { put, len, rng, R, L } = ctx;
  for (const zn of L.zones) {
    if (zn.type === "beach") continue;
    const g = new THREE.Mesh(new THREE.PlaneGeometry(zn.x1 - zn.x0, 130), MD.tmat(TX.grassTex()));
    g.rotation.x = -Math.PI / 2;
    g.position.set((zn.x0 + zn.x1) / 2, ZH[zn.type] + 0.03, -len - 71);
    g.receiveShadow = true;
    ctx.scene.add(g);
  }
  const gate = new THREE.Group();
  for (const s of [x0, x1]) MD.bx(gate, 1.4, 5, 1.4, 0xa16207, s, 2.5, 0);
  MD.bx(gate, x1 - x0, 1.4, 0.4, MD.tmat(TX.textTex(label, "#166534", "#fef9c3", "#fef9c3")), (x0 + x1) / 2, 5.8, 0);
  put(gate, 0, 0, -len - 10);
  for (let z = -len - 14; z > -len - 130; z -= 9) {
    for (const x of [x0 + 2.5, x1 - 2.5]) put(MD.bench(), x, ctx.W.heightAt(x), z, x < 0 ? -Math.PI / 2 : Math.PI / 2);
    put(MD.tree(rng), R(x0 + 4, x1 - 4), 0, z - 4);
    put(MD.tree(rng), x0 - R(2, 8), 0, z);
    put(MD.tree(rng), x1 + R(2, 8), 0, z - 3);
  }
}

const POP = {
  vestina(ctx) {
    const { R, pick, add, free, put, fixed, len, W, rng, scene } = ctx;
    // left: modern mural buildings
    let k = 0;
    for (let z = 40; z > -len + 30; ) {
      const w = R(12, 15), d = R(26, 36);
      put(MD.makeMuralBuilding({ w, d, face: 1, seed: k++ }), -13.2 - w / 2, 0, z - d / 2);
      z -= d + R(2, 4);
    }
    // right: hedges, trees and low palazzine
    const lowRow = (z0, z1) => {
      for (let z = z0; z > z1; ) {
        const w = R(9, 12), h = R(6, 9), d = R(10, 14);
        put(MD.makeBuilding({ w, h, d, wall: pick(["#fef3c7", "#fed7aa", "#f5e9d0", "#fde68a"]), style: "shutter", roof: "flat", balcony: rng() < 0.5, face: -1 }), 17 + w / 2, 0, z - d / 2);
        z -= d + R(2, 5);
      }
      for (let z = z0; z > z1 + 6; z -= 14) {
        put(MD.hedge(12), 12.5, 0.3, z - 7);
        put(MD.tree(rng), 15, 0, z - R(2, 12));
      }
    };
    lowRow(40, 7);
    lowRow(-13, -len + 30);
    // Poste Italiane start
    put(MD.posteOffice(), 17.6, 0, -3);
    fixed(MD.posteCounter(), 11.0, -1.5, 0.5, 1.2, 2.5);
    lamps(ctx, -11.85);
    lamps(ctx, 11.85);
    // monument park island
    const iz0 = -560, iz1 = -650, icz = (iz0 + iz1) / 2;
    const park = new THREE.Group();
    MD.bx(park, 7.2, 0.4, 90, MD.tmat(TX.grassTex()), 0, 0.2, 0);
    MD.bx(park, 7.4, 0.8, 0.6, 0x166534, 0, 0.6, 44.7);
    MD.bx(park, 7.4, 0.8, 0.6, 0x166534, 0, 0.6, -44.7);
    for (const s of [-1, 1]) MD.bx(park, 0.6, 0.8, 90, 0x166534, s * 3.4, 0.6, 0);
    for (const dz of [-14, 14]) {
      MD.bx(park, 2.2, 1, 2.2, 0xd6d3d1, 0, 0.9, dz);
      MD.cy(park, 0.3, 0.75, 7, 4, 0xe7e5e4, 0, 4.9, dz);
    }
    for (let dz = -38; dz <= 38; dz += 12) { const t = MD.tree(rng); t.position.set(dz % 24 ? -1.6 : 1.6, 0.4, dz); park.add(t); }
    put(park, 0, 0, icz);
    W.obstacles.push({ type: "park", mesh: park, x: 0, z: icz, base: 0, hw: 3.7, hd: 45, h: 9, kind: "big", alive: true, fixed: true });
    put(MD.makeSign("MONUMENTO", "#166534", "#ffffff", 3, 0.7), 0, 0.4, iz0 + 18);
    // market: stalls on sidewalks and road, vendors next to stalls
    const stallAt = (x, z) => {
      if (!free(x, z, 3)) return;
      add("stall", x, z, { rot: x < 0 ? 0 : Math.PI });
      if (rng() < 0.6) {
        const vx = x + (x < 0 ? 1.2 : -1.2);
        if (free(vx, z + 1.8, 0.6)) add("vendor", vx, z + R(-0.8, 0.8), { rot: x < 0 ? -Math.PI / 2 : Math.PI / 2 });
      }
    };
    for (let z = -230; z > -980; z -= R(14, 22) / ctx.diff.dens) stallAt(pick([-1, 1]) * R(8.4, 11), z);
    // dense road market with a winding corridor left free
    const xc = (z) => 3.0 * Math.sin((z + 240) / 45);
    const COLS = [-6.1, -4.1, -2.1, -0.1, 1.9, 3.9, 6.0];
    const crossings = [];
    for (let z = -275; z > -965; z -= 40) if (z > -482 || z < -728) crossings.push(z);
    for (let z = -245; z > -985; z -= 4.4) {
      if (z < -495 && z > -712) continue;
      if (crossings.some((cz) => Math.abs(cz - z) < 4.5)) continue;
      const c = xc(z);
      for (const cx of COLS) {
        const x = cx + R(-0.2, 0.2);
        if (Math.abs(x - c) < 3.0 || rng() < 0.05 || !free(x, z, 0.3)) continue;
        if (rng() < 0.22) fixed(MD.parasol(rng), x, z, 0.65, 0.65, 2.4, rng() * 6);
        else fixed(MD.makeStall(rng), x, z, 0.75, 1.45, 2.6, x < c ? 0 : Math.PI);
        const vx = x + (x < c ? 1.0 : -1.0);
        if (rng() < 0.18 && Math.abs(vx - c) > 2.7 && free(vx, z, 0.2)) add("vendor", vx, z + R(-0.5, 0.5), { rot: x < c ? -Math.PI / 2 : Math.PI / 2 });
      }
    }
    // shoppers with bags crossing the road at the market crossings
    W.obstacles = W.obstacles.filter((o) => {
      if (!crossings.some((cz) => Math.abs(cz - o.z) < Math.max(o.hd + 1.2, 4.5)) || o.type === "park") return true;
      o.mesh.parent && o.mesh.parent.remove(o.mesh);
      return false;
    });
    for (const cz of crossings) {
      for (let k = 0; k < 7; k++) {
        const st = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 3.2), MD.mat(0xf8fafc));
        st.rotation.x = -Math.PI / 2;
        put(st, -6 + k * 2, 0.02, cz);
      }
      const groups = 2 + (rng() < 0.5 * ctx.diff.dens ? 1 : 0);
      for (let n = 0; n < groups; n++) {
        const dir = n % 2 ? 1 : -1;
        const vx = dir * R(1.2, 2.2);
        const gx = R(-9, 9);
        const size = 1 + Math.floor(rng() * 3);
        for (let m = 0; m < size; m++) {
          add("shopper", Math.max(-10.4, Math.min(10.4, gx - dir * m * 0.9)), cz - 1.2 + n * 1.2 + R(-0.2, 0.2), { ai: "cross", vx, x0: -10.5, x1: 10.5, rot: dir > 0 ? -Math.PI / 2 : Math.PI / 2 });
        }
      }
    }
    for (let z = -260; z > -980; z -= 32) {
      const flags = new THREE.Group();
      MD.bx(flags, 14, 0.04, 0.04, 0x111827, 0, 5.6, 0);
      const fc = [0xdc2626, 0xffffff, 0x16a34a, 0xfacc15, 0x2563eb];
      for (let i = 0; i < 14; i++) MD.bx(flags, 0.5, 0.55, 0.04, fc[i % 5], -6.5 + i, 5.3, 0).rotation.z = Math.PI / 4;
      put(flags, 0, 0, z);
    }
    // arrosticini grills with smoke
    for (const gz of [-140, -470, -760, -1050]) {
      const gx = pick([-1, 1]) * R(8.5, 10.5);
      if (!free(gx, gz, 2.5)) continue;
      add("grill", gx, gz, { rot: Math.PI / 2 });
      add("vendor", gx + (gx < 0 ? -1.0 : 1.0), gz, { rot: gx < 0 ? -Math.PI / 2 : Math.PI / 2 });
      const sm = MD.smoke();
      sm.position.set(gx, W.heightAt(gx), gz);
      scene.add(sm);
      W.animated.push((dt, pz) => { if (Math.abs(pz - gz) < 120) MD.animateSmoke(sm, dt); });
      put(MD.makeSign("ARROSTICINI", "#dc2626", "#fef9c3", 2.4, 0.6), gx + (gx < 0 ? -1.6 : 1.6), W.heightAt(gx), gz - 1.5, Math.PI / 2);
    }
    put(MD.makeBanner("MERCATO", -12.3, 12.3, "#f97316"), 0, 0, -222);
    walkers(ctx, "shopper", -11, -7.6, -30, -len + 20, 16, 28);
    walkers(ctx, "shopper", 7.6, 11, -30, -len + 20, 16, 28);
    scatter(ctx, ["crate", "crate", "bin"], -11, -7.6, -40, -len + 20, 30, 50);
    scatter(ctx, ["crate", "crate", "bin"], 7.6, 11, -40, -len + 20, 30, 50);
    parkFinish(ctx, -12.5, 12.5, "PARCO VERDE");
  },

  corso(ctx) {
    const { R, pick, add, free, put, len, W, rng } = ctx;
    row(ctx, 1, -13.6, 40, -len + 30, () => ({ w: R(12, 15), h: R(18, 32), d: R(14, 18), wall: pick(["#fdba74", "#fcd34d", "#e2e8f0", "#fca5a5", "#f5d0a9"]), style: pick(["modern", "hotel"]), balcony: true, gap: R(2, 4) }));
    row(ctx, -1, 13.6, 40, -len + 50, () => ({ w: R(9, 11), h: R(6, 9), d: R(9, 12), wall: pick(["#fef3c7", "#fde68a", "#fed7aa", "#fecaca"]), style: "shutter", roof: "tile", gap: R(1, 3), awning: rng() < 0.3 ? ["#dc2626", "#ffffff"] : null }));
    lamps(ctx, -12.85, 24);
    lamps(ctx, 12.85, 24);
    const gate = new THREE.Group();
    for (const s of [-1, 1]) MD.bx(gate, 0.7, 2.6, 0.7, 0xfef3c7, 0, 1.3, s * 1.8);
    for (let k = -4; k <= 4; k++) MD.bx(gate, 0.08, 2, 0.08, 0x111827, 0, 1, k * 0.38);
    MD.bx(gate, 0.1, 0.1, 3, 0x111827, 0, 2, 0);
    put(gate, 13.2, 0.3, 1);
    put(MD.makeSign("CORSO UMBERTO", "#1d4ed8", "#ffffff", 3.4, 0.8), -12.6, 0.3, 4, Math.PI / 2);
    for (let z = -110; z > -len + 40; z -= 140) {
      for (let k = 0; k < 7; k++) {
        const s = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 4), MD.mat(0xf8fafc));
        s.rotation.x = -Math.PI / 2;
        s.rotation.z = Math.PI / 2;
        put(s, -6 + k * 2, 0.02, z);
      }
      for (let n = 0; n < 2; n++) {
        const dir = n ? 1 : -1;
        add("person", R(-6, 6), z + R(-1.2, 1.2), { ai: "cross", vx: dir * R(1.4, 2.2), x0: -7.5, x1: 7.5, rot: dir > 0 ? -Math.PI / 2 : Math.PI / 2 });
      }
    }
    const lanes = [-5.25, -1.75, 1.75, 5.25];
    for (let z = -170; z > -len + 60; z -= R(110, 150) / ctx.diff.dens) {
      const lx = pick(lanes);
      if (!free(lx, z, 4)) continue;
      add("barrier", lx, z, {});
      add("barrier", lx, z - 9, {});
      for (let k = 1; k < 4; k++) {
        add("cone", lx - 1.5, z - k * 2.2);
        add("cone", lx + 1.5, z - k * 2.2);
      }
      add("lavori", lx < 0 ? -7.8 : 7.8, z + 4, {});
      const pile = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.0, 6), MD.mat(0x9ca3af));
      put(pile, lx, 0.5, z - 4.5);
      W.blocks.push({ x0: lx - 1.6, x1: lx + 1.6, z0: z - 9.5, z1: z + 0.5 });
    }
    // crashed / badly parked cars jutting onto the sidewalk
    for (let z = -90; z > -len + 50; z -= R(60, 95) / ctx.diff.dens) {
      const s = pick([-1, 1]);
      const x = s * 7.4;
      if (!free(x, z, 4)) continue;
      const o = add("parkedcar", x, z, { rot: s * R(0.35, 0.6) + (s > 0 ? 0 : Math.PI) });
      o.mesh.position.y = 0.15;
      o.mesh.rotation.z = s * 0.06;
      o.base = 0;
      W.blocks.push({ x0: s > 0 ? 3.6 : -9, x1: s > 0 ? 9 : -3.6, z0: z - 2.5, z1: z + 2.5 });
    }
    scatter(ctx, ["pothole"], -6.3, 6.3, -50, -len + 20, 22, 40);
    for (let z = -130; z > -len + 60; z -= R(90, 130)) {
      const x = pick(lanes);
      if (free(x, z, 4)) add("ramp", x, z);
    }
    for (let z = -80; z > -len + 30; z -= R(55, 85) / ctx.diff.dens) {
      const s = rng() < 0.5 ? -1 : 1;
      const x = s * (rng() < 0.5 ? 9 : 11);
      if (free(x, z, 3)) add("wall", x, z);
    }
    walkers(ctx, "person", -12.2, -7.6, -30, -len + 20, 18, 30);
    walkers(ctx, "person", 7.6, 12.2, -30, -len + 20, 18, 30);
    scatter(ctx, ["bin", "crate"], -12, 12, -60, -len + 20, 40, 60);
    // Asilo finish
    put(MD.asilo(), 20, 0, -len - 8);
    const rb = MD.rainbowGate(6);
    put(rb, 10, 0.3, -len - 4);
    for (let k = 0; k < 6; k++) put(MD.tree(rng), 16 + k * 2.5, 0, -len - 24 - k * 3);
    put(MD.makeBuilding({ w: 26, h: 9, d: 12, wall: "#fecaca", style: "shutter", roof: "tile" }), 0, 0, -len - 50);
  },

  lungomare(ctx) {
    const { R, pick, add, free, put, fixed, len, W, rng, scene } = ctx;
    row(ctx, 1, -11.6, 40, -len + 20, () => ({ w: R(14, 18), h: R(22, 42), d: R(16, 22), wall: pick(["#f8fafc", "#fef3c7", "#e0f2fe", "#ffe4e6", "#fde68a"]), style: "hotel", balcony: true, gap: R(3, 6) }));
    lamps(ctx, -10.85, 22);
    // retro bar start
    fixed(MD.retroBar(), 13.4, -0.5, 1.0, 2.0, 3);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, len + 400), new THREE.MeshLambertMaterial({ color: 0x0ea5e9 }));
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(234, 0.2, -len / 2);
    scene.add(sea);
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(2, len + 400), MD.mat(0xe0f2fe));
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(34.5, 0.33, -len / 2);
    scene.add(foam);
    const bt = TX.bikeTex().clone();
    bt.needsUpdate = true;
    bt.repeat.set(1, (len + 180) / 8);
    const bike = new THREE.Mesh(new THREE.PlaneGeometry(2.6, len + 180), new THREE.MeshLambertMaterial({ map: bt }));
    bike.rotation.x = -Math.PI / 2;
    bike.position.set(13.2, 0.315, -len / 2);
    bike.receiveShadow = true;
    scene.add(bike);
    for (let z = -6; z > -len - 60; z -= 12) add("palm", 0, z, {});
    for (let z = 0; z > -len - 60; z -= R(5, 8)) for (let x = 17; x < 32; x += R(5, 8)) put(MD.beachUmbrella(rng), x + R(-1, 1), 0.3, z + R(-1, 1));
    for (let z = -40; z > -len + 20; z -= R(35, 60) / ctx.diff.dens) {
      const x = R(9, 12);
      if (free(x, z, 3)) add("palm", x, z, {});
    }
    // barking dogs
    for (let z = -60; z > -len + 30; z -= R(30, 50) / ctx.diff.dens) {
      const x = pick([R(8.8, 14), R(-10.4, -8.6)]);
      if (free(x, z, 3)) add("dog", x, z, { ai: "chase", x0: x > 0 ? 8.5 : -10.5, x1: x > 0 ? 14.5 : -8.4 });
    }
    for (let z = -50; z > -len + 20; z -= R(26, 40) / ctx.diff.dens) {
      const x = R(9, 12.5);
      const dir = rng() < 0.5 ? -1 : 1;
      if (free(x, z, 2.5)) add("tourist", x, z, { ai: "cross", vx: dir * R(0.8, 1.4), x0: 8.6, x1: 12.6, rot: dir > 0 ? -Math.PI / 2 : Math.PI / 2 });
    }
    // weaving bikes, e-scooters and motor scooters
    const weaver = (type, cx, amp, vz, z) => {
      if (!free(cx, z, 3)) return;
      add(type, cx, z, { ai: "weave", extra: { cx, amp, wf: R(0.6, 1.3), vz } });
    };
    for (let z = -70; z > -len + 40; z -= R(28, 45) / ctx.diff.dens) {
      const r = rng();
      if (r < 0.3) weaver("bicycle", 13.2, 0.8, pick([-1, 1]) * R(4, 7), z);
      else if (r < 0.55) weaver("monopattino", pick([10.2, 13.2]), 1.2, -R(4, 8), z);
      else if (r < 0.8) weaver("moto", pick([3, 6]), 1.4, -R(9, 14), z);
      else weaver("moto", pick([-3, -6]), 1.4, R(8, 12), z);
    }
    walkers(ctx, "person", -10.4, -8.6, -30, -len + 20, 30, 50);
    scatter(ctx, ["ball"], 9, 14, -60, -len + 20, 50, 80);
    scatter(ctx, ["pothole"], -7.4, -1.6, -80, -len + 20, 50, 80);
    scatter(ctx, ["pothole"], 1.6, 7.4, -80, -len + 20, 50, 80);
    for (let z = -150; z > -len + 60; z -= R(100, 150)) {
      const x = pick([-6, -3, 3, 6]);
      if (free(x, z, 4)) add("ramp", x, z);
    }
    // Porto Allegro mall finish
    put(MD.mallFacade(36), 2, 0, -len - 30);
    for (let z = -len + 60; z > -len - 28; z -= 8) {
      put(MD.palm(rng), 14.2, 0.3, z);
      put(MD.palm(rng), -10.8, 0.3, z);
    }
  },
};
