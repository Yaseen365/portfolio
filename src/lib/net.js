const COLS = 15, ROWS = 4, HEIGHT = 32, PAD = 14;

// a small cloth net: knots joined by strings, hung between two posts
export function createNet(root) {
  const canvas = document.createElement("canvas");
  root.append(canvas);
  const ctx = canvas.getContext("2d");
  let knots = [], strings = [], width = 0, open = 0, time = 0;

  function build(w) {
    width = w;
    const dpr = window.devicePixelRatio || 1;
    const cw = w + PAD * 2, ch = HEIGHT + PAD * 2 + 16;
    canvas.width = cw * dpr;
    canvas.height = ch * dpr;
    canvas.style.width = `${cw}px`;
    canvas.style.height = `${ch}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    knots = [];
    strings = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = PAD + (c * w) / (COLS - 1), y = PAD + (r * HEIGHT) / (ROWS - 1);
        knots.push({ x, y, px: x, py: y, pinned: c === 0 || c === COLS - 1 });
        const i = r * COLS + c;
        if (c) strings.push([i - 1, i, w / (COLS - 1)]);
        if (r) strings.push([i - COLS, i, HEIGHT / (ROWS - 1)]);
      }
    }
    for (let i = 0; i < 200; i++) simulate(1 / 60); // settle the sag so it hangs still
  }

  function simulate(dt) {
    for (const k of knots) {
      if (k.pinned) continue;
      const vx = (k.x - k.px) * 0.9, vy = (k.y - k.py) * 0.9;
      k.px = k.x;
      k.py = k.y;
      k.x += vx;
      k.y += vy + 140 * dt * dt; // gravity
    }
    for (let n = 0; n < 6; n++) {
      for (const [a, b, rest] of strings) {
        const p = knots[a], q = knots[b];
        const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
        const pull = (d - rest) / d / 2;
        if (!p.pinned) { p.x += dx * pull; p.y += dy * pull; }
        if (!q.pinned) { q.x -= dx * pull; q.y -= dy * pull; }
      }
    }
  }

  function draw() {
    ctx.save();
    ctx.beginPath();
    const edge = PAD + width * open;
    ctx.rect(0, 0, edge + 4, HEIGHT + PAD * 2 + 16); // unrolls left to right
    ctx.clip();
    ctx.strokeStyle = "#eceefa";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (const [a, b] of strings) {
      ctx.moveTo(knots[a].x, knots[a].y);
      ctx.lineTo(knots[b].x, knots[b].y);
    }
    ctx.stroke();
    ctx.lineWidth = 2.5; // top tape
    ctx.beginPath();
    knots.slice(0, COLS).forEach((k, i) => (i ? ctx.lineTo(k.x, k.y) : ctx.moveTo(k.x, k.y)));
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = "#eceefa";
    ctx.lineWidth = 3;
    ctx.beginPath(); // the two posts
    for (const x of open < 1 ? [PAD, edge] : [PAD, PAD + width]) {
      ctx.moveTo(x, PAD - 3);
      ctx.lineTo(x, PAD + HEIGHT + 14);
    }
    ctx.stroke();
  }

  return function step(dt, { w, show, ballX, crossed }) {
    if (w !== width) build(w);
    open = Math.max(0, Math.min(1, open + (show ? dt : -dt) / 0.9));
    time += dt;
    canvas.style.visibility = open ? "" : "hidden";
    if (!open) return;
    // the ball brushes the net as it passes over
    if (crossed) {
      for (const k of knots) {
        const near = Math.max(0, 1 - Math.abs(k.x - ballX) / 45);
        if (!k.pinned) k.py -= near * 4;
      }
    }
    simulate(dt);
    ctx.clearRect(0, 0, width + PAD * 2, HEIGHT + PAD * 2 + 16);
    draw();
  };
}