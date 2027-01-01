"use client";
import { useEffect } from "react";
import { cursorSvg } from "@/lib/cursor";
import { createNet } from "@/lib/net";
import { createVolley } from "@/lib/volley";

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
      const level = () => phone()
        ? document.querySelector("h1").getBoundingClientRect().top + window.scrollY - 50 // just above the name
        : window.innerHeight * rand(0.46, 0.72);
      const spot = (i) =>
        window.innerWidth * (phone() ? (i ? rand(0.6, 0.85) : rand(0.08, 0.38)) : (i ? rand(0.9, 0.95) : rand(0.76, 0.83)));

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

      const say = (p, text, court) => {
        if (duel > 0.5 && !court) return; // only the volleyball talks while parked
        p.tag.textContent = text;
        p.tag.hidden = false;
        clearTimeout(p.timer);
        p.timer = setTimeout(() => { p.tag.hidden = true; }, 1000);
      };

      // the ball rolls in from the right first
      const ballEl = make("ball");
      const netEl = make("net");
      const drawNet = createNet(netEl);
      const volley = createVolley();
      const shadow = make("shadow");
      const ball = {
        x: window.innerWidth + 10,
        y: Math.max(players[0].y, players[1].y) - 220, // start in the air so it bounces in
        vx: -window.innerWidth * 0.18,
        vy: 0,
        state: "loose",
      };
      let owner = 0, timer = -2, moved = false, miss = false;
      let offset = 0, lastScroll = window.scrollY, last = performance.now();
      let pointer = { x: 0, y: 0 }, trail = [];
      let duel = 0, lift = 0, awayFor = 0; // duel: 1 = parked in the corner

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
        const blocked =
          duel > 0.5 || lift > 0 ||
          e.target.closest?.("button, a, input") ||
          document.documentElement.classList.contains("agent-on") ||
          Math.hypot(e.clientX - ball.x, e.clientY + window.scrollY - ball.y) > 34;
        if (blocked) return;
        e.preventDefault();
        ball.state = "user";
        pointer = { x: e.clientX, y: e.clientY + window.scrollY };
        trail = [{ ...pointer, t: performance.now() }];
        document.documentElement.classList.add("holding");
        say(players[0], "😮 hey!");
        say(players[1], "🥺 our ball!");
      });

      on("pointermove", (e) => {
        if (ball.state !== "user") return;
        pointer = { x: e.clientX, y: e.clientY + window.scrollY };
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
            p.ty = clamp(pointer.y + 90, phone() ? 60 : window.innerHeight * 0.46, window.innerHeight * 0.9);
            p.hop = Math.abs(Math.sin(now / 160 + i * 1.7)) * clamp((p.y - pointer.y) * 0.35, 0, 60);
          });
          if (Math.random() < dt * 0.8) say(players[Math.random() < 0.5 ? 0 : 1], "🥺 give it");
                } else if (ball.state === "held") {
          [ball.x, ball.y] = tip(players[owner]);
          timer -= dt;
          if (timer <= 0) {
            const from = players[owner], to = players[1 - owner];
            // only the catcher moves: they run to where the ball is going
            to.tx = spot(1 - owner);
            to.ty = level();
            const flight = phone() ? rand(0.6, 0.75) : rand(0.9, 1.2); // lower arcs on phones
            miss = Math.random() < 0.1;
            const dir = to.tx > from.x ? 1 : -1; // a miss carries on the way it was thrown
            const overshoot = miss ? dir * (dir < 0 ? rand(100, 280) : rand(40, 100)) : 0;
            ball.vx = (to.tx + 3 + overshoot - ball.x) / flight;
            ball.vy = (to.ty - 5 - ball.y - 0.5 * G * flight * flight) / flight;
            from.hop = 14; // a little jump as they throw
            ball.state = "air";
            timer = flight;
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
            p.ty = clamp(ball.y + 5, phone() ? 60 : window.innerHeight * 0.4, window.innerHeight - 50);
            if (Math.abs(p.x + 3 - ball.x) < 16 && Math.abs(p.y - ball.y) < 60) {
              owner = i;
              ball.state = "held";
              moved = false;
              timer = 0.5;
              say(p, "🏃 got it");
            }
          }
        }

                // they stay where they are; 5 seconds after leaving the screen they drop into the corner
        const agentOn = document.documentElement.classList.contains("agent-on");
        const gone = window.scrollY > Math.max(players[0].y, players[1].y) + 40;
        awayFor = gone && ball.state !== "user" ? awayFor + dt : 0;
        const ease = Math.min(1, dt * 3);
        if (!gone) {
          duel -= duel * ease;
          lift -= lift * ease;
        } else if (awayFor > 5 && duel < 0.5) {
          duel = 1;
          lift = 1; // start above the screen
        } else {
          lift = Math.max(0, lift - dt / 3); // come down from above
        }

        // volleyball court in the bottom-right corner
        const mix = (from, to) => from + (to - from) * duel;
        const w = window.innerWidth, h = window.innerHeight;
        const up = lift * h * 1.1;
        const floor = h - (agentOn ? 190 : 60); // stay clear of the agent panel
                const cx = w - (w < 700 ? 90 : 140); // middle of the court
                const court = volley(dt, { cx, floor, playing: duel > 0.5 && lift < 0.02 });
        court.says.forEach(([i, text]) => say(players[i], text, true));
        const places = court.places;
        const opacity = mix(0.7, 0.15);
        const layer = duel > 0.5 ? "5" : "";

        players.forEach((p, i) => {
          if (p.wait <= 0) {
            const free = w < 700 || ball.state === "loose" || ball.state === "user";
            const edge = free ? 6 : w * 0.75; // stay in the right quarter, except to fetch or chase
            p.x += clamp((clamp(p.tx, edge, w - 40) - p.x) * 5, -520, 520) * dt;
            p.y += clamp((p.ty - p.y) * 4, -300, 300) * dt;
          }
          const x = mix(p.x, places[i].x), y = mix(p.y - p.hop - window.scrollY, places[i].y) - up;
          p.el.style.opacity = opacity;
                    p.el.style.zIndex = duel > 0.5 ? (i ? "4" : "6") : "";
          const parked = duel > 0.5;
          // the left player is mirrored so the two face each other
          p.el.querySelector("svg").style.transform = parked ? `rotate(${45 + places[i].lean}deg)` : "";
          // parachute: shown only while coming down
          if (!p.chute) {
            const c = p.tag.style.backgroundColor;
            p.chute = document.createElement("span");
            p.chute.className = "chute";
            p.chute.innerHTML = `<svg width="70" height="66" viewBox="0 0 70 66">
              <path d="M5 30L35 64M25 30L35 64M45 30L35 64M65 30L35 64" stroke="#eceefa" stroke-opacity="0.6" />
              <path d="M3 31C3 -7 67 -7 67 31Q56 23 46 31Q35 23 24 31Q14 23 3 31Z" fill="${c}" />
              <path d="M24 31C22 10 28 3 35 3S48 10 46 31Q35 23 24 31Z" fill="#fff" fill-opacity="0.35" />
            </svg>`;
            p.el.append(p.chute);
          }
          const falling = parked && lift > 0.01;
                    p.chute.style.left = parked ? "16px" : "";
          p.chute.classList.toggle("open", falling);
          p.tag.style.visibility = falling ? "hidden" : "";
          const swing = falling ? Math.sin(now / 400 + i * 2) * Math.min(1, lift * 3) : 0;
          p.el.style.transform = `translate(${x + swing * 18}px, ${y}px) scale(${mix(1, places[i].size)}) rotate(${swing * 10}deg)`;
          // keep the bubble readable and inside the screen
          p.tag.style.left = parked ? "auto" : "";
          p.tag.style.right = parked ? "0" : "";
          p.tag.style.translate = parked ? "none" : "";
          p.tag.style.transformOrigin = parked ? "right bottom" : "";
          p.tag.style.scale = parked ? `${0.85 / places[i].size}` : "";
        });
                // the net unrolls once both players have landed
        const netW = w < 700 ? 120 : 160;
        const netLeft = cx + 14 - netW / 2 - 14;
        netEl.style.translate = `${netLeft}px ${floor - 66}px`;
        drawNet(dt, {
          w: netW,
          show: duel > 0.5 && lift < 0.02,
          ballX: court.ball.x - netLeft,
          crossed: court.netHit,
        });

        const b = court.ball;
        const bx = mix(ball.x, b.x);
        const by = mix(ball.y - window.scrollY, b.y) - up;
        const size = mix(1, b.size);
        ballEl.classList.toggle("up", ball.state === "user");
        ballEl.style.transform = `translate(${bx}px, ${by}px) scale(${size * (1 + b.squash * 0.3)}, ${size * (1 - b.squash * 0.3)})`;
        ballEl.style.opacity = opacity;
        ballEl.style.zIndex = duel > 0.5 ? (b.behind ? "4" : "6") : "";

        // a shadow that shrinks as the ball goes higher
        shadow.style.transform = `translate(${b.x - 7}px, ${b.ground}px) scale(${b.size * (1 - Math.min(0.6, b.height / 150))})`;
        shadow.style.opacity = duel > 0.5 && lift < 0.02 ? "0.5" : "0";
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