"use client";
import { useEffect } from "react";
import { cursorSvg } from "@/lib/cursor";

const G = 1600;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export default function Catch() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame, startTimer;
    const nodes = [];
    const listeners = [];
    const on = (type, fn, options) => {
      window.addEventListener(type, fn, options);
      listeners.push([type, fn, options]);
    };
    const make = (className) => {
      const el = document.createElement("div");
      el.className = className;
      document.body.append(el);
      nodes.push(el);
      return el;
    };

    function begin() {
      if (nodes.length) return;
      const phone = () => window.innerWidth < 700;
      const level = () => window.innerHeight * (phone() ? rand(0.8, 0.9) : rand(0.46, 0.72));
      const spot = (i) =>
        window.innerWidth * (phone() ? (i ? rand(0.6, 0.85) : rand(0.08, 0.38)) : (i ? rand(0.8, 0.93) : rand(0.56, 0.7)));

      const players = ["#4fe3b0", "#ff9ecb"].map((color, i) => {
        const el = make("crew player");
        el.innerHTML = cursorSvg(color, 34);
        const tag = document.createElement("span");
        tag.className = "tag";
        tag.style.backgroundColor = color;
        tag.hidden = true;
        el.append(tag);
        const x = window.innerWidth + 60 + i * 50, y = level();
        return { el, tag, x, y, tx: x, ty: y, hop: 0, wait: 0.9 + i * 0.35, timer: 0 };
      });

      const say = (p, text) => {
        p.tag.textContent = text;
        p.tag.hidden = false;
        clearTimeout(p.timer);
        p.timer = setTimeout(() => { p.tag.hidden = true; }, 1000);
      };

      // the ball rolls in from the right first
      const ballEl = make("ball");
      const ball = {
        x: window.innerWidth + 10,
        y: Math.max(players[0].y, players[1].y) + 28,
        vx: -window.innerWidth * 0.8,
        vy: 0,
        state: "loose",
      };
      let owner = 0, timer = -1.6, moved = false, miss = false;
      let offset = 0, lastScroll = window.scrollY, last = performance.now();
      let pointer = { x: 0, y: 0 }, trail = [];
      let depth = 0; // 0 = up close, 1 = far away

      // where a point appears once the game has moved back
      const project = (x, y) => {
        const cx = window.innerWidth / 2, cy = window.innerHeight * 0.35;
        const k = 1 - 0.4 * depth;
        return [cx + (x - cx) * k, cy + (y - cy) * k];
      };

      const tip = (p) => [p.x + 3, p.y + offset - p.hop - 5];

      const fly = (dt) => {
        const floor = Math.max(players[0].y, players[1].y) + 28;
        ball.vy += G * dt;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        if ((ball.x < 8 && ball.vx < 0) || (ball.x > window.innerWidth - 8 && ball.vx > 0)) ball.vx *= -0.7;
        if (ball.y > floor) {
          ball.y = floor;
          ball.vy = Math.abs(ball.vy) < 90 ? 0 : -ball.vy * 0.62;
          ball.vx *= Math.exp(-dt * (ball.vy ? 4 : 2.5));
        }
      };

      on("pointerdown", (e) => {
        const [seenX, seenY] = project(ball.x, ball.y);
        const blocked =
          e.target.closest?.("button, a, input") ||
          document.documentElement.classList.contains("agent-on") ||
          Math.hypot(e.clientX - seenX, e.clientY - seenY) > 34;
        if (blocked) return;
        e.preventDefault();
        ball.state = "user";
        pointer = { x: e.clientX, y: e.clientY };
        trail = [{ ...pointer, t: performance.now() }];
        document.documentElement.classList.add("holding");
        say(players[0], "😮 hey!");
        say(players[1], "🥺 our ball!");
      });

      on("pointermove", (e) => {
        if (ball.state !== "user") return;
        pointer = { x: e.clientX, y: e.clientY };
        const t = performance.now();
        trail = [...trail, { ...pointer, t }].filter((s) => t - s.t < 110);
      });

      const release = () => {
        if (ball.state !== "user") return;
        const t = performance.now();
        const first = trail.find((s) => t - s.t < 110);
        const seconds = first ? Math.max(16, t - first.t) / 1000 : 1;
        ball.vx = first ? clamp((pointer.x - first.x) / seconds, -2200, 2200) : 0;
        ball.vy = first ? clamp((pointer.y - first.y) / seconds, -2200, 2200) : 0;
        ball.state = "loose";
        timer = 0;
        document.documentElement.classList.remove("holding");
      };
      on("pointerup", release);
      on("pointercancel", release);
      on("blur", release);
      on("touchmove", (e) => { if (ball.state === "user") e.preventDefault(); }, { passive: false });

      function step(now) {
        frame = requestAnimationFrame(step);
        const dt = clamp((now - last) / 1000, 0, 0.033);
        last = now;

        // drift into the distance while the visitor reads or the agent drives
        const busy =
          window.scrollY > window.innerHeight * 0.3 ||
          document.documentElement.classList.contains("agent-on");
        depth += ((busy && ball.state !== "user" ? 1 : 0) - depth) * Math.min(1, dt * 2.5); 

        // lag behind on scroll, then slide back down
        const scrolled = window.scrollY - lastScroll;
        lastScroll = window.scrollY;
        offset = clamp(offset - scrolled * 0.5, -window.innerHeight * 0.45, 0) * Math.exp(-dt * 2.5);

        players.forEach((p, i) => {
          p.hop = Math.max(0, p.hop - dt * 120);
          if (p.wait > 0) {
            p.wait -= dt;
            if (p.wait <= 0) p.tx = spot(i);
          }
        });

        if (ball.state === "user") {
          ball.x = pointer.x;
          ball.y = pointer.y;
          players.forEach((p, i) => {
            p.tx = pointer.x + (i ? 45 : -60);
            p.ty = clamp(pointer.y + 90, window.innerHeight * 0.46, window.innerHeight * 0.9);
            p.hop = Math.abs(Math.sin(now / 160 + i * 1.7)) * clamp((p.y - pointer.y) * 0.35, 0, 60);
          });
          if (Math.random() < dt * 0.8) say(players[Math.random() < 0.5 ? 0 : 1], "🥺 give it");
        } else if (ball.state === "held") {
          [ball.x, ball.y] = tip(players[owner]);
          timer -= dt;
          if (timer <= 0 && !moved) {
            players.forEach((p, i) => { p.tx = spot(i); p.ty = level(); });
            moved = true;
            timer = rand(0.7, 1.5);
          } else if (timer <= 0) {
            const to = players[1 - owner];
            const flight = rand(0.9, 1.2);
            miss = Math.random() < 0.27;
            const overshoot = miss ? (to.x > players[owner].x ? 1 : -1) * rand(60, 130) : 0;
            ball.vx = (to.x + 3 + overshoot - ball.x) / flight;
            ball.vy = (to.y - 5 - ball.y - 0.5 * G * flight * flight) / flight;
            ball.state = "air";
            timer = flight;
            moved = false;
          }
        } else if (ball.state === "air") {
          fly(dt);
          timer -= dt;
          if (timer <= 0 && !miss) {
            owner = 1 - owner;
            ball.state = "held";
            timer = rand(0.3, 0.8);
            say(players[owner], "🙌");
          } else if (timer <= 0) {
            ball.state = "loose";
            timer = 0;
            say(players[1 - owner], "😅 missed!");
          }
        } else {
          fly(dt);
          timer += dt;
          if (timer > 0.6) {
            const i = Math.abs(players[0].x - ball.x) < Math.abs(players[1].x - ball.x) ? 0 : 1;
            const p = players[i];
            p.tx = ball.x - 3;
            p.ty = clamp(ball.y + 5, window.innerHeight * 0.4, window.innerHeight - 50);
            if (Math.abs(p.x + 3 - ball.x) < 16 && Math.abs(p.y - ball.y) < 60) {
              owner = i;
              ball.state = "held";
              moved = false;
              timer = 0.5;
              say(p, "🏃 got it");
            }
          }
        }

        players.forEach((p) => {
          if (p.wait <= 0) {
            p.x += clamp((clamp(p.tx, 6, window.innerWidth - 40) - p.x) * 5, -520, 520) * dt;
            p.y += clamp((p.ty - p.y) * 4, -300, 300) * dt;
          }
          const [sx, sy] = project(p.x, p.y + offset - p.hop);
          p.el.style.transform = `translate(${sx}px, ${sy}px) scale(${1 - 0.45 * depth})`;
          p.el.style.opacity = 1 - 0.5 * depth;
        });
        if (ball.state === "held") [ball.x, ball.y] = tip(players[owner]);
        ballEl.classList.toggle("up", ball.state === "user");
        const [bx, by] = project(ball.x, ball.y);
        ballEl.style.transform = `translate(${bx}px, ${by}px) scale(${1 - 0.45 * depth})`;
        ballEl.style.opacity = 1 - 0.5 * depth;
      }
      frame = requestAnimationFrame(step);
    }

    const later = () => {
      clearTimeout(startTimer);
      startTimer = setTimeout(begin, 3000);
    };
    on("catch:start", later);
    on("intro:done", (e) => { if (e.detail.skipped) later(); });

    return () => {
      clearTimeout(startTimer);
      cancelAnimationFrame(frame);
      listeners.forEach(([type, fn, options]) => window.removeEventListener(type, fn, options));
      nodes.forEach((n) => n.remove());
      document.documentElement.classList.remove("holding");
    };
  }, []);

  return null;
}