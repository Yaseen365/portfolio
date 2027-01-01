"use client";
import { useEffect, useRef } from "react";

const WORDS = ["plan()", "act()", "observe()", "call_tool()", "reflect()", "memory.save()", "route()", "deploy()"];

export default function NetworkBackground() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas.getContext("2d");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lite = window.matchMedia("(pointer: coarse)").matches; // phones and tablets
    const mouse = { x: -999, y: -999 };
    const move = (e) => { mouse.x = e.clientX; mouse.y = e.clientY; };
    window.addEventListener("pointermove", move);

    const nodes = Array.from({ length: lite ? 22 : 65 }, () => ({
      hx: Math.random() * window.innerWidth,
      hy: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      x: 0, y: 0, glow: 0,
    }));
    const packets = Array.from({ length: 48 }, (_, i) => ({
      from: nodes[i % 19], to: nodes[(i + 1) % 19], t: Math.random(),
    }));

    const line = (a, b, color) => {
      g.strokeStyle = color;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    };
    const dot = (x, y, r, color) => {
      g.fillStyle = color;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    };
    const halo = (x, y, radius, stops) => {
      const fill = g.createRadialGradient(x, y, 0, x, y, radius);
      stops.forEach(([at, color]) => fill.addColorStop(at, color));
      g.fillStyle = fill;
      g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    };

    let last = 0, depth = 0, frame;

    function draw(now) {
      // phones draw every other frame, which is plenty for a slow background
      if (lite && now - last < 30) {
        frame = requestAnimationFrame(draw);
        return;
      }
      // the canvas size stays put when the phone's address bar moves
      const w = canvas.clientWidth, h = canvas.clientHeight;

      // draw at the screen's real resolution, so phones stay sharp
      const ratio = lite ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
      }
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.clearRect(0, 0, w, h);

      const dt = Math.max(0, Math.min((now - last) / 16.7, 3));
      last = now;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - h);
      depth += (Math.min(1, window.scrollY / maxScroll) - depth) * 0.06 * dt;
      const k = Math.max(0, Math.min(1, (depth - 0.1) / 0.75));
      const s = 0.5 - Math.cos(Math.PI * k) / 2; // 0 = network, 1 = AI core
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.5, T = now / 1000;

      // two slow colour glows
      [["143,124,255", 0.25, 0.3], ["79,227,176", 0.75, 0.7]].forEach(([rgb, fx, fy], i) => {
        const x = w * (fx + Math.sin(T / 9 + i * 3) * 0.2);
        const y = h * (fy + Math.cos(T / 12 + i) * 0.2);
        halo(x, y, Math.max(w, h) * 0.45, [[0, `rgba(${rgb},${0.22 + 0.25 * s})`], [1, `rgba(${rgb},0)`]]);
      });

      if (s > 0.01) {
        halo(cx, cy, R * (0.38 + Math.sin(T * 2) * 0.03), [
          [0, `rgba(255,255,255,${0.5 * s})`],
          [0.25, `rgba(255,110,190,${0.35 * s})`],
          [1, "rgba(143,124,255,0)"],
        ]);

        for (let j = 1; j < 6; j++) {
          g.save();
          g.translate(cx, cy);
          g.rotate(T * (j % 2 ? 0.25 : -0.18) + j);
          g.strokeStyle = `rgba(${j % 2 ? "143,124,255" : "79,227,176"},${0.6 * s})`;
          g.lineWidth = j % 2 ? 2 : 6;
          g.setLineDash([R * 0.08 * j, R * 0.05, 4, R * 0.05]);
          g.beginPath(); g.arc(0, 0, R * (0.14 + j * 0.17) * (2 - s), 0, Math.PI * 2); g.stroke();
          g.restore();
        }

        g.font = "14px monospace";
        g.fillStyle = `rgba(79,227,176,${0.7 * s})`;
        WORDS.forEach((word, j) => {
          g.fillText(word, w * ((j * 0.137 + 0.04) % 1), h - ((T * (30 + j * 6) + j * 190) % (h + 40)));
        });
      }

      g.lineWidth = 1;
      nodes.forEach((n, i) => {
        n.hx = (n.hx + n.vx * dt + w) % w;
        n.hy = (n.hy + n.vy * dt + h) % h;
        const angle = i * 2.4 + T * (0.15 + (i % 4) * 0.08);
        const orbit = R * (0.35 + (i % 4) * 0.24);
        n.x = n.hx + (cx + Math.cos(angle) * orbit * 1.35 - n.hx) * s;
        n.y = n.hy + (cy + Math.sin(angle) * orbit * 0.6 - n.hy) * s;
      });

      // thunder from the core
      if (s > 0.8 && !calm && Math.sin(T * 9) > 0.3) {
        const target = nodes[Math.floor(T * 7) % nodes.length];
        g.save();
        g.strokeStyle = "rgba(255,190,225,0.95)";
        g.shadowColor = "#ff2e88";
        g.shadowBlur = lite ? 0 : 16;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(cx, cy);
        for (let j = 1; j < 8; j++) {
          g.lineTo(
            cx + ((target.x - cx) * j) / 8 + (Math.random() - 0.5) * 36,
            cy + ((target.y - cy) * j) / 8 + (Math.random() - 0.5) * 36
          );
        }
        g.lineTo(target.x, target.y);
        g.stroke();
        g.restore();
        target.glow = 1;
      }

      nodes.forEach((n, i) => {
        const reach = 150 - 50 * s;
        for (const other of nodes.slice(i + 1)) {
          const d = Math.hypot(n.x - other.x, n.y - other.y);
          if (d < reach) line(n, other, `rgba(143,124,255,${(1 - d / reach) * (0.55 + 0.35 * s)})`);
        }
        const dm = Math.hypot(n.x - mouse.x, n.y - mouse.y);
        if (dm < 220) line(n, mouse, `rgba(79,227,176,${1 - dm / 220})`);
        dot(n.x, n.y, 2.5 + 3 * s + n.glow * 5, n.glow > 0.05 ? "#4fe3b0" : "#8f7cff");
        n.glow *= 0.93;
      });

      packets.slice(0, lite ? 8 : 14 + Math.round(34 * s)).forEach((p) => {
        p.t += 0.006 * dt;
        if (p.t >= 1) {
          p.to.glow = 1;
          p.from = p.to;
          const near = nodes
            .filter((n) => n !== p.from)
            .sort((a, b) => Math.hypot(a.x - p.from.x, a.y - p.from.y) - Math.hypot(b.x - p.from.x, b.y - p.from.y));
          p.to = near[Math.floor(Math.random() * 5)];
          p.t = 0;
        }
        dot(p.from.x + (p.to.x - p.from.x) * p.t, p.from.y + (p.to.y - p.from.y) * p.t, 3, "#eceefa");
      });

      if (!calm) frame = requestAnimationFrame(draw);
    }

    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
    };
  }, []);

  return <canvas ref={ref} className="network" aria-hidden="true" />;
}