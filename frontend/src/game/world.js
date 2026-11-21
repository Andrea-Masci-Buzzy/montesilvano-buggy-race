import * as THREE from "three";
import * as TX from "./textures";
import * as MD from "./models";

export const ZH = { road: 0, side: 0.3, median: 0.35, promenade: 0.3, beach: 0.3 };
const PASTEL = ["#fde68a", "#fecaca", "#fed7aa", "#bbf7d0", "#fef3c7", "#fbcfe8", "#e0f2fe"];

export function buildWorld(scene, L, diff, rng) {
  const len = L.length;
  const zStart = 50, zEnd = -(len + 140);
  const total = zStart - zEnd, cz = (zStart + zEnd) / 2;
  const R = (a, b) => a + rng() * (b - a);
  const pick = (arr) => arr[(rng() * arr.length) | 0];
  const W = { len, obstacles: [], powerups: [], blocks: [], bounds: L.bounds, lanes: L.lanes };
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
    const o = { type, mesh, x, z, base, hw: opt.hw ?? def.hw, hd: opt.hd ?? def.hd, h: def.h, kind: def.kind, ai: opt.ai || null, vx: opt.vx || 0, vz: opt.vz || 0, x0: opt.x0, x1: opt.x1, alive: true, phase: rng() * 6 };
    W.obstacles.push(o);
    return o;
  };
  const free = (x, z, r = 2.5) => !W.obstacles.some((o) => Math.abs(o.z - z) < o.hd + r && Math.abs(o.x - x) < o.hw + r * 0.6);
  const ctx = { scene, L, W, R, pick, add, free, put, rng, len, diff };

  // ground
  const base = new THREE.Mesh(new THREE.PlaneGeometry(500, total), MD.mat(L.ground));
  base.rotation.x = -Math.PI / 2;
  base.position.set(0, -0.03, cz);
  base.receiveShadow = true;
  scene.add(base);
  for (const zn of L.zones) {
    const w = zn.x1 - zn.x0, cx = (zn.x0 + zn.x1) / 2;
    if (zn.type === "road") {
      const t = TX.roadTex(zn.lines || []).clone();
      t.needsUpdate = true;
      t.repeat.set(1, total / 16);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, total), new THREE.MeshLambertMaterial({ map: t }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(cx, 0, cz);
      m.receiveShadow = true;
      scene.add(m);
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

const POP = {
  vestina(ctx) {
    const { R, pick, add, free, put, len, W, rng } = ctx;
    const house = () => ({ w: R(8, 11), h: R(7, 13), d: R(8, 12), wall: pick(PASTEL), style: "shutter", roof: rng() < 0.6 ? "tile" : "flat", gap: R(0.5, 2), awning: rng() < 0.4 ? pick([["#16a34a", "#ffffff"], ["#dc2626", "#ffffff"], ["#2563eb", "#ffffff"]]) : null });
    row(ctx, 1, -12.6, 40, -len + 30, house);
    row(ctx, -1, 12.6, 40, -len + 30, house);
    lamps(ctx, -11.85);
    lamps(ctx, 11.85);
    put(MD.makeSign("VIA VESTINA", "#1d4ed8", "#ffffff", 3.2, 0.8), 11.8, 0.3, 6, Math.PI / 2);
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
    W.blocks.push({ x0: -3.8, x1: 3.8, z0: icz - 45, z1: icz + 45 });
    put(MD.makeSign("MONUMENTO", "#166534", "#ffffff", 3, 0.7), 0, 0.4, iz0 + 18);
    // market
    for (let z = -270; z > -960; z -= R(13, 20) / ctx.diff.dens) {
      const s = rng() < 0.5 ? -1 : 1;
      const x = s * R(8.4, 11);
      if (free(x, z, 3)) add("stall", x, z, { rot: s < 0 ? 0 : Math.PI });
    }
    for (let z = -280; z > -960; z -= R(30, 50)) {
      if (z < -525 && z > -685) continue;
      const x = pick([-1, 1]) * 5.6;
      if (free(x, z, 3)) add("van", x, z, { rot: x < 0 ? Math.PI : 0 });
    }
    put(MD.makeBanner("MERCATO", -12.3, 12.3, "#f97316"), 0, 0, -262);
    walkers(ctx, "elder", -11, -7.6, -30, -len + 20, 14, 24);
    walkers(ctx, "elder", 7.6, 11, -30, -len + 20, 14, 24);
    walkers(ctx, "person", -11, -7.6, -40, -len + 20, 40, 60);
    scatter(ctx, ["crate", "crate", "bin"], -11, 11, -40, -len + 20, 18, 30);
    // park entrance finish
    for (const s of [-1, 1]) {
      for (let k = 0; k < 6; k++) put(MD.tree(rng), s * R(14, 22), 0, -len - 15 - k * 8);
    }
    const gate = new THREE.Group();
    for (const s of [-1, 1]) MD.bx(gate, 1.4, 5, 1.4, 0xe7e5e4, s * 13.5, 2.5, 0);
    MD.bx(gate, 28, 1.4, 0.4, MD.tmat(TX.textTex("INGRESSO PARCO", "#166534", "#fef9c3", "#fef9c3")), 0, 5.8, 0);
    put(gate, 0, 0, -len - 22);
    for (let k = 0; k < 10; k++) put(MD.tree(rng), R(-12, 12), 0, -len - 32 - k * 6);
  },

  corso(ctx) {
    const { R, pick, add, free, put, len, W, rng } = ctx;
    row(ctx, 1, -13.6, 40, -len + 30, () => ({ w: R(12, 15), h: R(18, 32), d: R(14, 18), wall: pick(["#fdba74", "#fcd34d", "#e2e8f0", "#fca5a5", "#f5d0a9"]), style: pick(["modern", "hotel"]), balcony: true, gap: R(2, 4) }));
    row(ctx, -1, 13.6, 40, -len + 50, () => ({ w: R(9, 11), h: R(6, 9), d: R(9, 12), wall: pick(["#fef3c7", "#fde68a", "#fed7aa", "#fecaca"]), style: "shutter", roof: "tile", gap: R(1, 3), awning: rng() < 0.3 ? ["#dc2626", "#ffffff"] : null }));
    lamps(ctx, -12.85, 24);
    lamps(ctx, 12.85, 24);
    // home gate start
    const gate = new THREE.Group();
    for (const s of [-1, 1]) MD.bx(gate, 0.7, 2.6, 0.7, 0xfef3c7, 0, 1.3, s * 1.8);
    for (let k = -4; k <= 4; k++) MD.bx(gate, 0.08, 2, 0.08, 0x111827, 0, 1, k * 0.38);
    MD.bx(gate, 0.1, 0.1, 3, 0x111827, 0, 2, 0);
    put(gate, 13.2, 0.3, 4);
    put(MD.makeSign("CORSO UMBERTO", "#1d4ed8", "#ffffff", 3.4, 0.8), -12.6, 0.3, 4, Math.PI / 2);
    // crosswalks with pedestrians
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
    // roadworks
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
      const sx = lx < 0 ? -7.8 : 7.8;
      const sg = add("lavori", sx, z + 4, {});
      sg.hw = 0.9;
      const pile = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.0, 6), MD.mat(0x9ca3af));
      put(pile, lx, 0.5, z - 4.5);
      W.blocks.push({ x0: lx - 1.6, x1: lx + 1.6, z0: z - 9.5, z1: z + 0.5 });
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
    // school finish
    const school = MD.makeBuilding({ w: 16, h: 11, d: 30, wall: "#fde68a", style: "modern", roof: "flat", face: -1 });
    put(school, 22, 0, -len - 18);
    MD.bx(school, 0.3, 1.6, 14, MD.tmat(TX.textTex("SCUOLA ELEMENTARE", "#1d4ed8", "#ffffff", "#ffffff")), -8.2, 8.5, 0);
    put(MD.makeBuilding({ w: 26, h: 9, d: 12, wall: "#fecaca", style: "shutter", roof: "tile" }), 0, 0, -len - 50);
  },

  lungomare(ctx) {
    const { R, pick, add, free, put, len, W, rng, scene } = ctx;
    row(ctx, 1, -11.6, -40, -len + 20, () => ({ w: R(14, 18), h: R(22, 42), d: R(16, 22), wall: pick(["#f8fafc", "#fef3c7", "#e0f2fe", "#ffe4e6", "#fde68a"]), style: "hotel", balcony: true, gap: R(3, 6) }));
    const mall = MD.makeBuilding({ w: 26, h: 14, d: 70, wall: "#e2e8f0", style: "modern", face: 1 });
    put(mall, -11.6 - 13, 0, 10);
    MD.bx(mall, 0.4, 3, 30, MD.tmat(TX.textTex("PORTO ALLEGRO", "#0ea5e9", "#ffffff", "#ffffff")), 13.3, 11, 0);
    lamps(ctx, -10.85, 22);
    // sea
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, len + 400), new THREE.MeshLambertMaterial({ color: 0x0ea5e9 }));
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(234, 0.2, -len / 2);
    scene.add(sea);
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(2, len + 400), MD.mat(0xe0f2fe));
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(34.5, 0.33, -len / 2);
    scene.add(foam);
    // bike path
    const bt = TX.bikeTex().clone();
    bt.needsUpdate = true;
    bt.repeat.set(1, (len + 180) / 8);
    const bike = new THREE.Mesh(new THREE.PlaneGeometry(2.6, len + 180), new THREE.MeshLambertMaterial({ map: bt }));
    bike.rotation.x = -Math.PI / 2;
    bike.position.set(13.2, 0.315, -len / 2);
    bike.receiveShadow = true;
    scene.add(bike);
    // median palms
    for (let z = -6; z > -len - 60; z -= 12) add("palm", 0, z, {});
    // beach umbrellas
    for (let z = 0; z > -len - 60; z -= R(5, 8)) for (let x = 17; x < 32; x += R(5, 8)) put(MD.beachUmbrella(rng), x + R(-1, 1), 0.3, z + R(-1, 1));
    // promenade
    for (let z = -40; z > -len + 20; z -= R(35, 60) / ctx.diff.dens) {
      const x = R(9, 14);
      if (free(x, z, 3)) add("palm", x, z, {});
    }
    for (let z = -70; z > -len + 30; z -= R(45, 70) / ctx.diff.dens) {
      const x = pick([R(8.8, 14), R(-10.4, -8.6)]);
      if (free(x, z, 3)) add("dog", x, z, { ai: "chase", x0: x > 0 ? 8.5 : -10.5, x1: x > 0 ? 14.5 : -8.4 });
    }
    for (let z = -50; z > -len + 20; z -= R(22, 34) / ctx.diff.dens) {
      const x = R(9, 14);
      const dir = rng() < 0.5 ? -1 : 1;
      if (free(x, z, 2.5)) add("tourist", x, z, { ai: "cross", vx: dir * R(0.8, 1.4), x0: 8.6, x1: 14.4, rot: dir > 0 ? -Math.PI / 2 : Math.PI / 2 });
    }
    walkers(ctx, "person", -10.4, -8.6, -30, -len + 20, 30, 50);
    scatter(ctx, ["ball"], 9, 14, -60, -len + 20, 50, 80);
    scatter(ctx, ["pothole"], -7.4, -1.6, -80, -len + 20, 60, 90);
    scatter(ctx, ["pothole"], 1.6, 7.4, -80, -len + 20, 60, 90);
    for (let z = -150; z > -len + 60; z -= R(110, 160)) {
      const x = pick([-6, -3, 3, 6]);
      if (free(x, z, 4)) add("ramp", x, z);
    }
    // beach bar finish
    const bar = new THREE.Group();
    MD.bx(bar, 6, 3.2, 5, 0x0ea5e9, 0, 1.6, 0);
    MD.bx(bar, 7, 0.4, 6, 0xfacc15, 0, 3.4, 0);
    MD.bx(bar, 0.3, 1.4, 6, MD.tmat(TX.textTex("BEACH BAR", "#f97316", "#ffffff", "#ffffff")), -3.2, 4.3, 0);
    put(bar, 12, 0.3, -len - 14);
    for (let k = 0; k < 4; k++) put(MD.beachUmbrella(rng), 9 + k * 1.8, 0.3, -len - 22 - k * 2);
  },
};
