// Level 1 bot: mode 'plain' ignores shoppers, mode 'wait' brakes at crossings when a shopper is near the corridor
(mode) => {
  const g = window.__mbp, p = g.p, W = g.W;
  const xc = (z) => 3.0 * Math.sin((z + 240) / 45);
  const tgt = (z) => (z < -509 && z > -680 ? 5.4 : xc(z - 6));
  g.paused = true; g.state = "play"; g.time = 999; g.lives = 3; g.invuln = 0; g.shieldT = 0;
  p.z = -200; p.x = xc(-206); p.vx = 0; p.speed = 0;
  const hits = [];
  const orig = g.collide.bind(g);
  g.collide = (o, dt) => { const l = g.lives; orig(o, dt); if (g.lives < l) hits.push([o.type, +o.x.toFixed(2), +o.z.toFixed(1), +p.x.toFixed(2), +p.z.toFixed(1)]); };
  const crossers = W.obstacles.filter((o) => o.ai === "cross");
  let steps = 0, waits = 0, minSpeedNearCross = 99;
  while (p.z > -1000 && steps < 20000 && g.state === "play") {
    const t = tgt(p.z), d = t - p.x;
    g.keys.left = d < -0.2; g.keys.right = d > 0.2;
    let brake = false;
    if (mode === "wait") {
      for (const o of crossers) {
        const dz = p.z - o.z;
        if (dz > 0 && dz < 9 && Math.abs(o.x - tgt(o.z)) < 2.5 + 1.2) brake = true;
      }
    }
    g.keys.brake = brake;
    if (brake) waits++;
    g.update(1 / 60); steps++;
  }
  g.collide = orig;
  g.keys.left = g.keys.right = g.keys.brake = false;
  return { mode, lives: g.lives, hits, steps, simSec: +(steps / 60).toFixed(1), endZ: +p.z.toFixed(1), state: g.state, waits };
}
