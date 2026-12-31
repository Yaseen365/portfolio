// Court coordinates: x = left/right, d = depth (0 near, 0.5 net, 1 far), h = height
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const toward = (from, to, max) => from + clamp(to - from, -max, max);
const HOME = [0.06, 0.94];

export function createVolley() {
  const players = HOME.map((d) => ({ x: 0, d, jump: 0, lean: 0 }));
  const ball = { x: 0, d: HOME[0], h: 12, vx: 0, vd: 0, vh: 0, squash: 0 };
  let phase = "held", owner = 0, timer = 1, shot = null, rallies = 0, time = 0;

  function hit(by, serve) {
    const to = 1 - by;
    // some returns are too flat and catch the net (never a serve)
    const fault = !serve && rallies > 1 && Math.random() < 0.28;
    shot = {
      from: { x: ball.x, d: ball.d, h: ball.h },
      to: { x: rand(-38, 38), d: to ? rand(0.62, 0.9) : rand(0.05, 0.25) },
      time: serve ? 1.35 : rand(0.95, 1.2),
      peak: rand(60, 85),
      fault, u: 0, by,
    };
    players[by].jump = 1;
    rallies++;
    phase = "air";
  }

  return function step(dt, { cx, floor, playing }) {
    const says = [];
    let netHit = false;
    time += dt;

    if (!playing) {
      phase = "held"; owner = 0; timer = 1; rallies = 0;
      players.forEach((p, i) => Object.assign(p, { x: 0, d: HOME[i], jump: 0, lean: 0 }));
    }

    // where each player wants to be
    const goals = players.map((p, i) => ({ x: Math.sin(time * (i ? 1.9 : 1.5) + i * 2) * 14, d: HOME[i] }));
    if (phase === "air") goals[1 - shot.by] = { x: shot.to.x, d: shot.to.d };
    if (phase === "loose" && timer > 0.35) goals[owner] = { x: ball.x, d: ball.d };

    players.forEach((p, i) => {
      const before = p.x;
      p.x = toward(p.x, goals[i].x, 110 * dt);
      p.d = toward(p.d, goals[i].d, 0.75 * dt);
      const speed = dt ? (p.x - before) / dt : 0;
      p.lean += (clamp(speed * 0.18, -18, 18) - p.lean) * Math.min(1, dt * 10); // lean into the run
      p.jump = Math.max(0, p.jump - dt * 2.6);
    });

    if (phase === "air") {
      shot.u = Math.min(1, shot.u + dt / shot.time);
      const u = shot.u, { from, to } = shot;
      const netAt = clamp((0.5 - from.d) / (to.d - from.d), 0.05, 0.95);
      ball.x = from.x + (to.x - from.x) * u;
      ball.d = from.d + (to.d - from.d) * u;
      if (shot.fault) {
        const k = u / netAt;
        ball.h = from.h + (3 - from.h) * k + Math.sin(Math.PI * k) * 14;
        if (u >= netAt) { // into the net: rebound to the hitter's side
          netHit = true;
          phase = "loose";
          owner = shot.by;
          timer = 0;
          ball.vd = (owner ? 1 : -1) * rand(0.25, 0.45);
          ball.vx = (Math.random() < 0.5 ? -1 : 1) * rand(45, 90);
          ball.vh = rand(20, 60);
          says.push([1 - owner, "😄"]);
        }
      } else {
        ball.h = from.h + (12 - from.h) * u + 4 * shot.peak * u * (1 - u);
        if (u >= 1) hit(1 - shot.by, false);
      }
    } else if (phase === "loose") {
      timer += dt;
      ball.vh -= 420 * dt;
      ball.x += ball.vx * dt;
      ball.d += ball.vd * dt;
      ball.h += ball.vh * dt;
      if (Math.abs(ball.x) > 70) ball.vx *= -0.6;
      ball.x = clamp(ball.x, -70, 70);
      ball.d = owner ? clamp(ball.d, 0.6, 1) : clamp(ball.d, 0, 0.4);
      if (ball.h < 0) {
        ball.h = 0;
        if (ball.vh < -40) ball.squash = 1;
        ball.vh = ball.vh < -40 ? -ball.vh * 0.55 : 0;
        ball.vx *= 0.8;
        ball.vd *= 0.7;
      }
      if (ball.h === 0) { ball.vx *= Math.exp(-dt * 3); ball.vd *= Math.exp(-dt * 3); }
      const p = players[owner];
      if (timer > 0.8 && Math.abs(p.x - ball.x) < 7 && Math.abs(p.d - ball.d) < 0.06 && ball.h < 8) {
        phase = "held";
        timer = 1.1;
        says.push([owner, "my bad 😅"]);
      }
    } else {
      // picked up: lift it, then serve again
      const p = players[owner];
      timer -= dt;
      ball.x = toward(ball.x, p.x, 120 * dt);
      ball.d = p.d;
      ball.h = toward(ball.h, 14, 40 * dt);
      if (timer <= 0 && playing) hit(owner, true);
    }

    ball.squash = Math.max(0, ball.squash - dt * 6);
    const ground = (d) => floor - d * 95;
    const size = (d) => 1 - 0.58 * d; // closer to you = bigger

    return {
      places: players.map((p) => ({
        x: cx + p.x,
        y: ground(p.d) - Math.sin(Math.PI * p.jump) * 16 * size(p.d),
        size: size(p.d),
        lean: p.lean,
      })),
      ball: {
        x: cx + 14 + ball.x,
        y: ground(ball.d) - 6 - ball.h,
        ground: ground(ball.d) + 6,
        size: 1.15 - 0.5 * ball.d,
        height: ball.h,
        squash: ball.squash,
        behind: ball.d > 0.5,
      },
      netHit,
      says,
    };
  };
}