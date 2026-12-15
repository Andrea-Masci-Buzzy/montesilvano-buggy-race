// Level 1: shopper AI behaviour + fixed stall collision + shield pass-through
() => {
  const g = window.__mbp, p = g.p, W = g.W, out = {};
  g.paused = true; g.state = "play"; g.time = 999;
  const fixedObs = W.obstacles.filter((o) => o.type === "fixed" || o.type === "stall");
  const overlap = (a, b) => Math.abs(a.x - b.x) < a.hw + b.hw && Math.abs(a.z - b.z) < a.hd + b.hd;
  // crossing shoppers
  const crossers = W.obstacles.filter((o) => o.ai === "cross" && o.type === "shopper");
  const stat = crossers.map((o) => ({ minX: o.x, maxX: o.x, bounces: 0, stuck: 0, baseBad: 0, z0: o.z, lastVx: Math.sign(o.vx), baseSeen: new Set() }));
  for (let s = 0; s < 60 * 40; s++) {
    crossers.forEach((o, i) => {
      g.moveAI(o, 1 / 60);
      const st = stat[i];
      st.minX = Math.min(st.minX, o.x); st.maxX = Math.max(st.maxX, o.x);
      if (Math.sign(o.vx) !== st.lastVx) { st.bounces++; st.lastVx = Math.sign(o.vx); }
      if (fixedObs.some((f) => overlap(o, f))) st.stuck++;
      if (Math.abs(o.base - W.heightAt(o.x)) > 1e-6 || Math.abs(o.mesh.position.y - o.base) > 1e-6) st.baseBad++;
      st.baseSeen.add(o.base);
      if (o.z !== st.z0) st.zMoved = true;
    });
  }
  out.crossers = stat.map((s) => ({ minX: +s.minX.toFixed(2), maxX: +s.maxX.toFixed(2), b: s.bounces, stuck: s.stuck, baseBad: s.baseBad, bases: [...s.baseSeen].map((v) => +v.toFixed(2)), z: s.z0 }));
  // sidewalk walking shoppers: overlap with stalls while walking
  const walkers = W.obstacles.filter((o) => o.ai === "walk" && o.type === "shopper");
  let walkOverlapFrames = 0; const walkOverlapIds = new Set();
  for (let s = 0; s < 60 * 20; s++) walkers.forEach((o, i) => { g.moveAI(o, 1 / 60); if (fixedObs.some((f) => overlap(o, f))) { walkOverlapFrames++; walkOverlapIds.add(i); } });
  out.walkers = walkers.length; out.walkersOverlappingStalls = walkOverlapIds.size; out.walkOverlapFrames = walkOverlapFrames;
  // fixed collision
  const road = W.obstacles.filter((o) => o.type === "fixed" && o.z < -260 && o.z > -480 && Math.abs(o.x) < 7).sort((a, b) => b.z - a.z);
  const runInto = (o, shield) => {
    g.lives = 3; g.invuln = 0; g.shieldT = 0; g.state = "play";
    if (shield) g.pickup("ciuccio");
    p.x = o.x; p.z = o.z + o.hd + 2.5; p.y = W.heightAt(p.x); p.vx = 0; p.speed = 9; p.grounded = true;
    g.keys.left = g.keys.right = false;
    let minZ = p.z, pushed = false, livesAfter = 3, zAtHit = null, speedAtHit = null;
    for (let s = 0; s < 90; s++) {
      const l = g.lives; g.update(1 / 60);
      if (g.lives < l && zAtHit === null) { zAtHit = +p.z.toFixed(2); speedAtHit = +p.speed.toFixed(2); pushed = p.z >= o.z + o.hd + 1.2 - 1e-6; }
      minZ = Math.min(minZ, p.z); p.x = o.x; p.vx = 0;
    }
    livesAfter = g.lives;
    return { obj: [o.type, +o.x.toFixed(2), +o.z.toFixed(1), o.hd], livesAfter, zAtHit, speedAtHit, pushed, minZ: +minZ.toFixed(2), passedThrough: minZ < o.z - o.hd, shieldT: +g.shieldT.toFixed(2) };
  };
  out.hitFixed = runInto(road[0], false);
  out.shieldFixed = runInto(road[5], true);
  // shield vs a few consecutive stalls
  return out;
}
