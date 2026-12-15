import * as THREE from "three";
import { buildWorld } from "./world";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { makePlayer, makeCar, CAR_COLORS, animatePerson, uvBox, makePalazzina, towerCrane, antennaTower, bake, grandHotel } from "./models";
import { facadeTex } from "./textures";
import { DIFF } from "./levels";
import { audio } from "./audio";

const GRAV = 24, HOP_V = 7.6, RAMP_V = 12.5, BOOST = 1.45;

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const KEYMAP = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "boost", KeyW: "boost", ShiftLeft: "boost", ShiftRight: "boost", ArrowDown: "brake", KeyS: "brake", Space: "hop" };

export class Game {
  constructor({ container, overlay, level, difficulty, cb, hold = false }) {
    this.L = level;
    this.D = DIFF[difficulty];
    this.traffic = Math.round(DIFF[difficulty].traffic * (level.traffic ?? 1));
    this.cb = cb;
    this.container = container;
    this.overlay = overlay;
    this.octx = overlay.getContext("2d");
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" }));
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2) * 0.6);
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.domElement.style.cssText = "width:100%;height:100%;display:block;image-rendering:pixelated;";
    r.domElement.setAttribute("data-testid", "game-canvas");
    container.prepend(r.domElement);

    const s = (this.scene = new THREE.Scene());
    s.background = new THREE.Color(level.sky);
    s.fog = new THREE.Fog(level.fog, 70, 200);
    this.camera = new THREE.PerspectiveCamera(68, 1, 0.5, 320);
    s.add(new THREE.HemisphereLight(0xdff4ff, 0xe8c48a, 1.1));
    const sun = (this.sun = new THREE.DirectionalLight(0xfff1d0, 1.9));
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 30, bottom: -30, near: 1, far: 120 });
    sun.shadow.bias = -0.0008;
    s.add(sun, sun.target);
    this.mountains = this.makeMountains();
    s.add(this.mountains);

    this.rng = mulberry32(level.num * 977 + (difficulty === "difficile" ? 13 : 0));
    this.W = buildWorld(s, level, this.D, this.rng);
    this.player = makePlayer(level.kind);
    s.add(this.player);

    this.st = level.stats;
    this.p = { x: level.startX, y: 0.3, z: 0, vx: 0, vy: 0, speed: 0, grounded: true, phase: 0, takeoffH: 0.3 };
    this.p.y = this.W.heightAt(this.p.x);
    this.maxLives = difficulty === "facile" ? 5 : 3;
    this.lives = this.maxLives;
    this.time = level.time[difficulty];
    this.score = 0;
    this.turbo = 100;
    this.boostT = 0; this.shieldT = 0; this.invuln = 0; this.shake = 0; this.curbCd = 0; this.hudT = 0;
    this.cars = [];
    this.state = hold ? "intro" : "count";
    this.countT = 3.99;
    this.lastCount = 4;
    this.endT = 0;
    this.paused = false;
    this.keys = {};
    this.lastTick = 99;

    this.onKey = (e) => this.handleKey(e);
    window.addEventListener("keydown", this.onKey);
    window.addEventListener("keyup", this.onKey);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.resize();
    this.clock = new THREE.Clock();
    this.updateCamera(1, true);
    if (hold) audio.stopMusic();
    else audio.startMusic(level.song);
    window.__mbp = this;
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  begin() {
    if (this.state !== "intro") return;
    this.state = "count";
    audio.startMusic(this.L.song);
  }

  makeMountains() {
    if (this.L.id === "vestina") return this.makeVestinaSkyline();
    if (this.L.id === "corso") return this.makeCorsoSkyline();
    if (this.L.id === "lungomare") {
      const g = new THREE.Group();
      const h = grandHotel();
      h.position.set(26, 0, 50);
      h.scale.setScalar(1.15);
      h.traverse((o) => {
        if (!o.material) return;
        o.material = o.material.clone();
        o.material.fog = false;
        o.castShadow = false;
      });
      g.add(h);
      return g;
    }
    const g = new THREE.Group();
    const walls = [0xf5e6c8, 0xf8fafc, 0xe9d5b5, 0xfde4cf, 0xdbeafe];
    const glass = new THREE.MeshLambertMaterial({ map: facadeTex("#f1e4c8", "hotel"), fog: false });
    const roofM = new THREE.MeshLambertMaterial({ color: 0xc2410c, flatShading: true, fog: false });
    const balM = new THREE.MeshLambertMaterial({ color: 0xffffff, fog: false });
    for (let i = 0; i < 11; i++) {
      const w = 14 + Math.random() * 8, h = 50 + Math.random() * 45, x = -170 + i * 34 + Math.random() * 8, z = -Math.random() * 30;
      const t = new THREE.Group();
      const tex = glass.clone();
      tex.color = new THREE.Color(walls[i % walls.length]);
      const body = new THREE.Mesh(uvBox(w, h, w, 3.2), tex);
      body.position.y = h / 2;
      t.add(body);
      const parts = [];
      for (let y = 4; y < h - 2; y += 3.2) {
        parts.push(new THREE.BoxGeometry(w + 1.6, 0.3, 0.9).translate(0, y, w / 2 + 0.45));
        parts.push(new THREE.BoxGeometry(w + 1.6, 0.8, 0.15).translate(0, y + 0.5, w / 2 + 0.9));
      }
      t.add(new THREE.Mesh(mergeGeometries(parts), balM));
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.7071, 1, 4).rotateY(Math.PI / 4), roofM);
      const rh = 14 + Math.random() * 14;
      roof.scale.set(w + 1, rh, w + 1);
      roof.position.y = h + rh / 2;
      t.add(roof);
      const spire = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6, 0.5), roofM);
      spire.position.y = h + rh + 2.5;
      t.add(spire);
      t.position.set(x, 0, z);
      g.add(t);
    }
    return g;
  }

  makeCorsoSkyline() {
    const g = new THREE.Group();
    const r = Math.random;
    const items = [];
    for (let i = 0; i < 5; i++) { const c = towerCrane(r); c.position.set(-72 + i * 34 + r() * 8, 0, 40 - r() * 20); c.rotation.y = (r() - 0.5) * 1.4; c.scale.setScalar(1.5); items.push(c); }
    for (let i = 0; i < 6; i++) { const a = antennaTower(r); a.position.set(-95 + i * 38 + r() * 10, 0, 30 - r() * 20); a.scale.setScalar(1.9); items.push(a); }
    const fog = new Map();
    for (const it of items) {
      bake(it);
      it.traverse((o) => {
        if (!o.material) return;
        if (!fog.has(o.material)) { const m = o.material.clone(); m.fog = false; fog.set(o.material, m); }
        o.material = fog.get(o.material);
        o.castShadow = false;
      });
      g.add(it);
    }
    return g;
  }

  makeVestinaSkyline() {
    const g = new THREE.Group();
    const fogless = new Map();
    for (let i = 0; i < 8; i++) {
      const b = makePalazzina({ w: 8, h: 12 + Math.random() * 7, d: 11 + Math.random() * 3, face: 1 });
      b.rotation.y = -Math.PI / 2;
      b.scale.setScalar(3);
      b.position.set(-150 + i * 42 + Math.random() * 8, 0, -Math.random() * 30);
      g.add(b);
    }
    g.traverse((o) => {
      if (!o.material) return;
      if (!fogless.has(o.material)) { const m = o.material.clone(); m.fog = false; fogless.set(o.material, m); }
      o.material = fogless.get(o.material);
    });
    return g;
  }

  handleKey(e) {
    if (e.type === "keydown" && (e.code === "Escape" || e.code === "KeyP")) {
      this.cb.onPauseToggle && this.cb.onPauseToggle();
      return;
    }
    const k = KEYMAP[e.code];
    if (!k) return;
    e.preventDefault();
    this.setInput(k, e.type === "keydown", e.repeat);
  }

  setInput(k, down, repeat = false) {
    if (k === "hop") {
      if (down && !repeat) this.hopQueued = true;
      return;
    }
    this.keys[k] = down;
  }

  setPaused(v) {
    this.paused = v;
    if (v) audio.pauseMusic();
    else {
      audio.resumeMusic();
      this.clock.getDelta();
    }
  }

  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.overlay.width = w;
    this.overlay.height = h;
  }

  event(text, sub, color = "#FEF08A") {
    this.cb.onEvent && this.cb.onEvent({ text, sub, color, id: Math.random() });
  }

  loop() {
    this.raf = requestAnimationFrame(this.loop);
    const raw = this.clock.getDelta();
    const dt = Math.min(raw, 0.05);
    this.adaptQuality(raw);
    if (!this.paused) this.update(dt);
    this.renderer.render(this.scene, this.camera);
  }

  adaptQuality(raw) {
    if (this.qDone) return;
    this.qFrames = (this.qFrames || 0) + 1;
    this.qTime = (this.qTime || 0) + raw;
    if (this.qFrames < 45 && this.qTime < 4) return;
    this.qDone = true;
    if (this.qTime / this.qFrames > 1 / 28) {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2) * 0.42);
      this.renderer.shadowMap.enabled = false;
      this.scene.traverse((o) => o.material && [].concat(o.material).forEach((m) => (m.needsUpdate = true)));
      this.resize();
    }
  }

  update(dt) {
    const p = this.p;
    if (this.state === "count") {
      this.countT -= dt;
      const n = Math.ceil(this.countT);
      if (n !== this.lastCount) {
        this.lastCount = n;
        if (n > 0) { audio.play("beep"); this.cb.onCount && this.cb.onCount(n); }
        else { audio.play("go"); this.cb.onCount && this.cb.onCount(0); this.state = "play"; }
      }
    } else if (this.state === "play") {
      this.updatePlayer(dt);
      this.time -= dt;
      const sec = Math.ceil(this.time);
      if (this.time < 10 && sec !== this.lastTick) { this.lastTick = sec; audio.play("tick"); }
      if (this.time <= 0) { this.time = 0; this.end(false, "time"); }
      if (-p.z >= this.W.len) this.end(true, "finish");
    } else if (this.state === "over" || this.state === "finish") {
      p.speed = Math.max(0, p.speed - 14 * dt);
      p.z -= p.speed * dt;
      this.endT -= dt;
      if (this.endT <= 0 && !this.endSent) {
        this.endSent = true;
        this.cb.onEnd && this.cb.onEnd(this.result);
      }
    }
    this.updateWorld(dt);
    this.updateTraffic(dt);
    this.updatePlayerMesh(dt);
    this.updateCamera(dt);
    this.drawLines();
    this.hudT -= dt;
    if (this.hudT <= 0) { this.hudT = 0.1; this.emitHud(); }
  }

  updatePlayer(dt) {
    const p = this.p, st = this.st, W = this.W, k = this.keys;
    this.boostT = Math.max(0, this.boostT - dt);
    this.shieldT = Math.max(0, this.shieldT - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.curbCd -= dt;
    let boosting = this.boostT > 0;
    if (k.boost && !boosting && this.turbo > 0) { boosting = true; this.turbo = Math.max(0, this.turbo - 38 * dt); }
    else if (!k.boost) this.turbo = Math.min(100, this.turbo + 9 * dt);
    if (boosting && !this.wasBoost) audio.play("boost");
    this.wasBoost = boosting;
    this.boosting = boosting;
    const target = st.max * (boosting ? BOOST : 1) * (k.brake ? 0.35 : 1);
    if (p.speed < target) p.speed = Math.min(target, p.speed + st.accel * (boosting ? 2.2 : 1) * dt);
    else p.speed = Math.max(target, p.speed - 16 * dt);

    const steer = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    const tvx = steer * st.steer * (0.55 + 0.45 * Math.min(1, p.speed / st.max));
    const grip = p.grounded ? st.grip : st.grip * 0.4;
    p.vx += (tvx - p.vx) * Math.min(1, grip * dt);
    this.tvx = tvx;

    let nx = p.x + p.vx * dt;
    const hCur = W.heightAt(p.x), hNew = W.heightAt(nx);
    if (hNew > hCur + 0.01 && p.y < hNew - 0.03) {
      nx = p.x;
      p.vx = -p.vx * 0.25;
      if (this.curbCd <= 0) {
        this.curbCd = 0.8;
        p.speed *= 0.88;
        this.shake = 0.15;
        audio.play("bump");
        this.event("CORDOLO!", "Salta con SPAZIO · Hop the curb", "#FCA5A5");
      }
    }
    const [b0, b1] = W.bounds;
    if (nx < b0 || nx > b1) { nx = Math.max(b0, Math.min(b1, nx)); p.vx = 0; }
    p.x = nx;
    p.z -= p.speed * dt;
    this.score += p.speed * dt * 0.6 * (boosting ? 1.5 : 1);

    const ground = W.heightAt(p.x);
    if (this.hopQueued && p.grounded) {
      p.vy = HOP_V;
      p.grounded = false;
      p.takeoffH = ground;
      audio.play("hop");
    }
    this.hopQueued = false;
    if (!p.grounded || p.y > ground + 0.01) {
      p.grounded = false;
      p.vy -= GRAV * dt;
      p.y += p.vy * dt;
      if (p.y <= ground) {
        p.y = ground;
        if (p.vy < -4) { audio.play("land"); this.shake = Math.max(this.shake, 0.08); }
        p.vy = 0;
        p.grounded = true;
        if (ground > p.takeoffH + 0.1) { this.score += 100; this.event("SALTO!", "Curb hop +100", "#86EFAC"); }
        p.takeoffH = ground;
      }
    } else {
      p.y = ground;
      p.takeoffH = ground;
    }
  }

  collide(o, dt) {
    const p = this.p;
    if (!o.alive || this.state !== "play") return;
    if (Math.abs(o.z - p.z) > o.hd + 1.1 || Math.abs(o.x - p.x) > o.hw + 0.5) return;
    if (o.kind === "pothole") {
      if (p.grounded && !o.hit) {
        o.hit = true;
        p.speed *= 0.55;
        p.vy = 3.5;
        p.grounded = false;
        this.shake = 0.3;
        audio.play("bump");
        this.event("BUCA!", "Pothole", "#FDBA74");
      }
      return;
    }
    if (o.kind === "ramp") {
      if (p.grounded && !o.hit) {
        o.hit = true;
        p.vy = RAMP_V;
        p.grounded = false;
        p.takeoffH = 0;
        this.score += 250;
        audio.play("ramp");
        this.event("SALTONE!", "Ramp jump +250", "#67E8F9");
      }
      return;
    }
    if (p.y > o.base + o.h - 0.05) return;
    if (this.shieldT > 0 && !o.fixed) {
      this.knock(o);
      this.score += 150;
      audio.play("smash");
      this.event("SMASH!", "Ciuccio d'Oro +150", "#FBBF24");
      return;
    }
    if (this.shieldT > 0) return;
    if (o.kind === "small") {
      this.knock(o);
      if (this.st.heavy) {
        p.speed *= 0.93;
        this.score += 50;
        audio.play("smash");
        this.event("SPAZZA VIA!", "Nonna power +50", "#FBBF24");
      } else {
        p.speed *= 0.4;
        this.shake = 0.25;
        audio.play("bump");
        this.event("OPS!", "Slowed down", "#FCA5A5");
      }
      return;
    }
    if (this.invuln > 0) return;
    this.lives -= 1;
    this.invuln = 1.8;
    p.speed *= 0.15;
    p.vx = Math.sign(p.x - o.x || 1) * 5;
    this.shake = 0.6;
    audio.play("crash");
    if (!o.fixed && o.type !== "palm" && o.type !== "stall" && o.type !== "van" && o.type !== "wall") this.knock(o);
    else p.z = Math.max(p.z, o.z + o.hd + 1.2);
    if (this.lives <= 0) this.end(false, "crash");
    else this.event("CRASH!", "-1 cuore · Lost a heart", "#F87171");
  }

  knock(o) {
    o.alive = false;
    const s = Math.sign(o.x - this.p.x) || 1;
    o.fly = { vx: s * (4 + Math.random() * 5), vy: 6 + Math.random() * 4, vz: -this.p.speed * 0.6 - 3, t: 0, rx: Math.random() * 8, rz: Math.random() * 8 };
  }

  updateWorld(dt) {
    const p = this.p, W = this.W;
    for (const f of W.animated) f(dt, p.z);
    for (const o of W.obstacles) {
      const dz = o.z - p.z;
      if (dz > 30 || dz < -170) continue;
      if (o.fly) {
        const f = o.fly;
        f.t += dt;
        f.vy -= GRAV * dt;
        o.mesh.position.x += f.vx * dt;
        o.mesh.position.y += f.vy * dt;
        o.mesh.position.z += f.vz * dt;
        o.mesh.rotation.x += f.rx * dt;
        o.mesh.rotation.z += f.rz * dt;
        if (f.t > 1.6) { o.mesh.visible = false; o.fly = null; }
        continue;
      }
      if (!o.alive) continue;
      if (o.ai) this.moveAI(o, dt);
      this.collide(o, dt);
    }
    for (const u of W.powerups) {
      if (u.taken) continue;
      const dz = u.z - p.z;
      if (dz > 10 || dz < -150) continue;
      u.mesh.userData.inner.rotation.y += dt * 2.5;
      u.mesh.position.y = u.y + Math.sin(performance.now() / 300 + u.z) * 0.2;
      if (this.state === "play" && Math.abs(dz) < 1.6 && Math.abs(u.x - p.x) < 1.4 && Math.abs(p.y + 1 - u.y) < 2) {
        u.taken = true;
        u.mesh.visible = false;
        this.pickup(u.type);
      }
    }
  }

  moveAI(o, dt) {
    const p = this.p;
    let moving = true;
    if (o.ai === "walk") {
      o.z += o.vz * dt;
    } else if (o.ai === "cross") {
      o.x += o.vx * dt;
      if (o.x > o.x1 || o.x < o.x0) {
        o.vx = -o.vx;
        o.x = Math.max(o.x0, Math.min(o.x1, o.x));
        o.mesh.rotation.y = o.vx > 0 ? -Math.PI / 2 : Math.PI / 2;
      }
      o.base = this.W.heightAt(o.x);
    } else if (o.ai === "weave") {
      o.z += o.vz * dt;
      o.t = (o.t || 0) + dt;
      o.x = o.cx + Math.sin(o.t * o.wf + o.phase) * o.amp;
      o.base = this.W.heightAt(o.x);
      o.mesh.rotation.y = (o.vz > 0 ? Math.PI : 0) + Math.cos(o.t * o.wf + o.phase) * 0.35 * (o.vz > 0 ? 1 : -1);
      o.mesh.position.set(o.x, o.base, o.z);
      return;
    } else if (o.ai === "chase") {
      const dz = p.z - o.z;
      if (dz < 40 && dz > -2) {
        o.barkT = (o.barkT ?? 0) - dt;
        if (o.barkT <= 0) { o.barkT = 1.2 + Math.random(); audio.play("bark"); }
        const tx = Math.max(o.x0, Math.min(o.x1, p.x));
        const vx = Math.sign(tx - o.x) * Math.min(4.5, Math.abs(tx - o.x) * 3);
        o.x += vx * dt;
        o.z += 3.5 * dt;
        o.mesh.rotation.y = Math.atan2(-vx, -3.5);
      } else moving = false;
    }
    o.mesh.position.set(o.x, o.base, o.z);
    if (moving) {
      o.phase += dt * (o.ai === "chase" ? 16 : 7);
      animatePerson(o.mesh, o.phase, 0.6);
    }
  }

  pickup(type) {
    this.score += 200;
    if (type === "biberon") {
      this.boostT = 5;
      audio.play("power");
      audio.play("boost");
      this.event("TURBO!", "Biberon Energetico · Turbo boost", "#67E8F9");
    } else if (type === "ciuccio") {
      this.shieldT = 6;
      audio.play("power");
      this.event("CIUCCIO D'ORO!", "Invincibile · Invincible", "#FBBF24");
    } else {
      this.time += 5;
      audio.play("time");
      this.event("+5 SECONDI!", "Arrosticini · Extra time", "#FDBA74");
    }
  }

  updateTraffic(dt) {
    const p = this.p, W = this.W, rng = Math.random;
    let tries = 0;
    while (W.lanes.length && this.cars.length < this.traffic && tries++ < 4 && -p.z < W.len - 40) {
      const lane = W.lanes[(rng() * W.lanes.length) | 0];
      const z = p.z - (lane.dir < 0 ? 80 + rng() * 120 : 140 + rng() * 90);
      if (this.cars.some((c) => c.lane === lane && Math.abs(c.z - z) < 16)) continue;
      const mesh = makeCar(CAR_COLORS[(rng() * CAR_COLORS.length) | 0]);
      mesh.rotation.y = lane.dir > 0 ? Math.PI : 0;
      this.scene.add(mesh);
      const speed = (lane.dir < 0 ? 7 + rng() * 6 : 10 + rng() * 6) * this.D.carSpeed;
      const x = W.laneX(lane, z);
      this.cars.push({ mesh, lane, x, z, vz: lane.dir * speed, hw: 0.95, hd: 2.0, h: 1.5, base: 0, kind: "big", type: "car", alive: true });
    }
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i];
      if (c.fly) {
        const f = c.fly;
        f.t += dt;
        f.vy -= GRAV * dt;
        c.mesh.position.x += f.vx * dt;
        c.mesh.position.y = Math.max(0, c.mesh.position.y + f.vy * dt);
        c.mesh.position.z += f.vz * dt;
        c.mesh.rotation.y += f.rx * dt;
      } else if (c.alive) {
        c.z += c.vz * dt;
        const tx = W.laneX(c.lane, c.z);
        c.x += (tx - c.x) * Math.min(1, dt * 2.2);
        c.mesh.position.set(c.x, 0, c.z);
        c.mesh.rotation.y = (c.lane.dir > 0 ? Math.PI : 0) + (tx - c.x) * 0.08 * -c.lane.dir;
        this.collide(c, dt);
      }
      if (c.z > p.z + 30 || c.z < p.z - 280 || (c.fly && c.fly.t > 2)) {
        this.scene.remove(c.mesh);
        this.cars.splice(i, 1);
      }
    }
  }

  updatePlayerMesh(dt) {
    const p = this.p, m = this.player;
    m.position.set(p.x, p.y, p.z);
    const drift = (this.tvx || 0) - p.vx;
    m.rotation.y = -Math.atan2(p.vx + drift * 0.6, Math.max(4, p.speed)) * 0.9;
    m.rotation.z = -p.vx * 0.012;
    p.phase += dt * (3 + p.speed * 0.55);
    animatePerson(m.userData.person, p.phase, p.grounded ? Math.min(1, p.speed / 8) * 0.9 : 0.3, false);
    m.userData.person.position.y = p.grounded ? Math.abs(Math.sin(p.phase)) * 0.08 : 0;
    m.visible = this.invuln > 0 ? Math.floor(performance.now() / 70) % 2 === 0 : true;
    const sh = m.userData.shield;
    sh.visible = this.shieldT > 0;
    if (sh.visible) { sh.rotation.y += dt * 3; sh.rotation.x += dt; sh.material.opacity = this.shieldT < 1.5 ? 0.3 + 0.4 * (Math.floor(performance.now() / 100) % 2) : 0.7; }
  }

  updateCamera(dt, snap = false) {
    const p = this.p, c = this.camera;
    const sp = Math.min(1.5, p.speed / this.st.max);
    const tx = p.x * 0.8, ty = p.y + 3.7 + sp * 0.3, tz = p.z + 6.6 + sp * 0.8;
    const a = snap ? 1 : 1 - Math.exp(-dt * 7);
    c.position.x += (tx - c.position.x) * a;
    c.position.y += (ty - c.position.y) * (snap ? 1 : 1 - Math.exp(-dt * 5));
    c.position.z = tz;
    this.shake = Math.max(0, this.shake - dt);
    const sk = this.shake * 0.8;
    c.position.x += (Math.random() - 0.5) * sk;
    c.position.y += (Math.random() - 0.5) * sk;
    c.lookAt(p.x * 0.9, p.y + 0.9, p.z - 11);
    c.rotation.z += -p.vx * 0.006;
    const fov = 66 + sp * 6 + (this.boosting ? 10 : 0);
    c.fov += (fov - c.fov) * Math.min(1, dt * 4);
    c.updateProjectionMatrix();
    this.sun.position.set(p.x - 18, 45, p.z + 12);
    this.sun.target.position.set(p.x, 0, p.z - 10);
    this.mountains.position.set(0, 0, p.z - 290);
  }

  drawLines() {
    const g = this.octx, w = this.overlay.width, h = this.overlay.height;
    g.clearRect(0, 0, w, h);
    const on = this.state === "play" && (this.boosting || this.p.speed > this.st.max * 1.05);
    if (!on) return;
    const cx = w / 2, cy = h * 0.45, R = Math.max(w, h) * 0.6;
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * Math.PI * 2;
      const r0 = R * (0.38 + Math.random() * 0.3);
      const r1 = r0 + R * (0.2 + Math.random() * 0.4);
      g.strokeStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.45})`;
      g.lineWidth = 1 + Math.random() * 3;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      g.stroke();
    }
  }

  emitHud() {
    this.cb.onHud && this.cb.onHud({
      score: Math.floor(this.score), time: this.time, lives: this.lives, maxLives: this.maxLives,
      progress: Math.min(1, Math.max(0, -this.p.z / this.W.len)),
      speed: Math.round(this.p.speed * 3.6), turbo: this.turbo,
      boostT: this.boostT, shieldT: this.shieldT, state: this.state,
    });
  }

  end(win, reason) {
    if (this.state === "over" || this.state === "finish") return;
    this.state = win ? "finish" : "over";
    this.endT = win ? 2.2 : 1.6;
    const timeBonus = win ? Math.floor(this.time) * 50 : 0;
    const lifeBonus = win ? this.lives * 300 : 0;
    const total = Math.floor((this.score + timeBonus + lifeBonus) * this.D.mult);
    this.result = { win, reason, base: Math.floor(this.score), timeBonus, lifeBonus, mult: this.D.mult, score: total, timeLeft: this.time, lives: this.lives };
    if (win) audio.stopMusic();
    else audio.startMusic("title");
    audio.play(win ? "win" : "lose");
    if (win) this.event("ARRIVO!", "Finish line", "#86EFAC");
    else this.event(reason === "time" ? "TEMPO SCADUTO!" : "GAME OVER", reason === "time" ? "Time up" : "No hearts left", "#F87171");
    this.emitHud();
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener("keydown", this.onKey);
    window.removeEventListener("keyup", this.onKey);
    this.ro.disconnect();
    audio.stopMusic();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
