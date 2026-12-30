"use client";
import { useEffect, useState } from "react";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tween = (ms, update) =>
  new Promise((resolve) => {
    const start = performance.now();
    (function frame(now) {
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      update(t);
      if (t < 1) requestAnimationFrame(frame);
      else resolve();
    })(start);
  });
const smooth = (t) => 0.5 - Math.cos(Math.PI * t) / 2;

export default function Repair() {
  const [greeting, setGreeting] = useState(false);

  useEffect(() => {
    const layer = document.createElement("div");
    document.body.append(layer);
    let dead = false;

    const make = (className, text = "") => {
      const el = document.createElement("div");
      el.className = className;
      el.textContent = text;
      layer.append(el);
      return el;
    };
    const cursor = (color) => {
      const c = make("crew");
      c.innerHTML = `<svg width="40" height="40" viewBox="0 0 28 28"><path d="M3 2l18 9-8 2-3 8z" fill="${color}" stroke="#fff" stroke-width="0.8" stroke-linejoin="round"/></svg>`;
      return c;
    };
    const put = (c, x, y, lean = 0) => { c.style.transform = `translate(${x}px, ${y}px) rotate(${lean}deg)`; };

    async function onDone({ detail }) {
      const letters = document.querySelectorAll("h1 span");
      const items = [letters[letters.length - 1], document.getElementById("chat")];
      if (detail.skipped) {
        items.forEach((el) => delete el.dataset.tilt);
        return;
      }

      items.forEach((el) => { el.style.transform = ""; el.style.rotate = `${el.dataset.tilt}deg`; });
      const swing = items[0].animate(
        [{ rotate: "14deg" }, { rotate: "28deg" }],
        { duration: 900, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }
      );
      await sleep(2400);
      if (dead) return;

      // rush in and brake
      const cy = window.innerHeight * 0.52;
      const stops = [window.innerWidth / 2 - 100, window.innerWidth / 2 + 60];
      const colors = ["#4fe3b0", "#ff9ecb"];
      const crew = await Promise.all(colors.map(async (color, i) => {
        const c = cursor(color);
        const dir = i ? -1 : 1;
        const from = stops[i] - dir * (window.innerWidth / 2 + 100);
        let skidded = false;
        await tween(1700, (t) => {
          const u = t - 1;
          const k = 1 + 2.4 * u * u * u + 1.4 * u * u;
          const lean = dir * 28 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.35) / 0.65)));
          put(c, from + (stops[i] - from) * k, cy, lean);
          if (!skidded && k >= 1) {
            skidded = true;
            const mark = make("skid", dir > 0 ? "SCREEECH! 💨" : "💨 SKRRT!");
            mark.style.left = `${stops[i] - (dir > 0 ? 150 : -40)}px`;
            mark.style.top = `${cy + 40}px`;
            setTimeout(() => mark.remove(), 1600);
          }
        });
        return c;
      }));

      // talk it over
      const talk = make("talk");
      talk.style.left = "50%";
      talk.style.top = `${cy - 40}px`;
      for (const [who, message] of [[0, "Wait, wait! 😱"], [1, "We left it crooked! 🙈"], [0, "Fix it. Quietly. 🤫"]]) {
        talk.textContent = `${["Bolt", "Nova"][who]}: ${message}`;
        talk.style.background = colors[who];
        await sleep(1500);
      }
      talk.remove();

      // fix both
      await Promise.all(items.map(async (el, i) => {
        const c = crew[i];
        const grip = () => {
          const r = el.getBoundingClientRect();
          return [r.x + r.width / 2 - 5, r.y + r.height / 2 - 4];
        };
        let x = stops[i], y = cy;
        await tween(1200, (t) => {
          const [tx, ty] = grip();
          x = stops[i] + (tx - stops[i]) * smooth(t);
          y = cy + (ty - cy) * smooth(t);
          put(c, x, y);
        });
        const from = parseFloat(getComputedStyle(el).rotate) || 0;
        el.style.rotate = `${from}deg`;
        if (i === 0) swing.cancel();
        el.classList.add("held");
        await tween(2200, (t) => {
          el.style.rotate = `${from * (1 - smooth(t))}deg`;
          put(c, ...grip());
        });
        el.style.rotate = "";
        el.classList.remove("held");
        delete el.dataset.tilt;
        [x, y] = grip();
        const exit = i ? window.innerWidth + 60 : -60;
        const gx = x;
        await tween(900, (t) => put(c, gx + (exit - gx) * smooth(t), y));
        c.remove();
      }));

      if (!dead) setGreeting(true);
    }

    window.addEventListener("intro:done", onDone);
    return () => {
      dead = true;
      layer.remove();
      window.removeEventListener("intro:done", onDone);
    };
  }, []);

  useEffect(() => {
    if (!greeting) return;
    const timer = setTimeout(() => setGreeting(false), 12000);
    return () => clearTimeout(timer);
  }, [greeting]);

  if (!greeting) return null;

  return (
    <div className="bot" role="status">
      <p>
        <b>Yooo, you made it! 🙌</b><br />
        Thanks for pulling up. Welcome to my portfolio. Just ask, and my agents will drive. 😎
      </p>
      <svg width="96" height="110" viewBox="0 0 96 110" aria-hidden="true">
        <path d="M48 18V6" stroke="#8f7cff" strokeWidth="4" />
        <circle cx="48" cy="6" r="5" fill="#ff9ecb" />
        <rect x="12" y="18" width="72" height="52" rx="24" fill="#eceefa" />
        <rect x="22" y="29" width="52" height="29" rx="14" fill="#161827" />
        <circle cx="37" cy="43" r="6" fill="#4fe3b0" />
        <circle cx="59" cy="43" r="6" fill="#4fe3b0" />
        <rect x="30" y="72" width="36" height="24" rx="12" fill="#8f7cff" />
        <path d="M68 80Q84 76 86 62" fill="none" stroke="#eceefa" strokeWidth="8" strokeLinecap="round" />
      </svg>
      <button onClick={() => setGreeting(false)} aria-label="Close greeting">✕</button>
    </div>
  );
}