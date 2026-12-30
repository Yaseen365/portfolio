"use client";
import { useEffect, useState } from "react";
import { cursorSvg } from "@/lib/cursor";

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
      c.innerHTML = cursorSvg(color, 40);
      return c;
    };
    const put = (c, x, y, lean = 0) => { c.style.transform = `translate(${x}px, ${y}px) rotate(${lean}deg)`; };

    const puff = (x, y) => {
      const d = make("dust");
      d.style.left = `${x}px`;
      d.style.top = `${y}px`;
      setTimeout(() => d.remove(), 600);
    };

    // peek from the edge, rush in, brake hard, rock back
    async function rushIn(c, dir, stop, y) {
      const edge = dir > 0 ? -60 : window.innerWidth + 20;
      await tween(500, (t) => put(c, edge + dir * 70 * smooth(t), y));
      await sleep(200);
      await tween(300, (t) => put(c, edge + dir * 70 * (1 - smooth(t)), y));

      const distance = Math.abs(stop - edge);
      const cruise = 450, brake = 750;
      const speed = distance / (cruise + brake / 2);
      const mark = make("skid");
      const startOfSkid = edge + dir * speed * cruise;
      let lastPuff = 0;

      await tween(cruise + brake, (t) => {
        const time = t * (cruise + brake);
        const b = Math.max(0, (time - cruise) / brake);
        const travelled = time < cruise ? speed * time : speed * cruise + speed * brake * (b - (b * b) / 2);
        const x = edge + dir * travelled;
        put(c, x, y, dir * 24 * Math.min(1, b * 4));
        if (b > 0) {
          mark.style.left = `${Math.min(startOfSkid, x) + 10}px`;
          mark.style.top = `${y + 38}px`;
          mark.style.width = `${Math.abs(x - startOfSkid)}px`;
          if (time - lastPuff > 90 && b < 0.8) {
            lastPuff = time;
            puff(x + 10, y + 36);
          }
        }
      });
      mark.classList.add("gone");
      setTimeout(() => mark.remove(), 900);

      await tween(600, (t) => {
        const fade = 1 - t;
        put(c, stop - dir * 16 * Math.sin(t * Math.PI * 2) * fade, y, dir * 24 * Math.cos(t * Math.PI * 3) * fade);
      });
      put(c, stop, y);
    }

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
      await sleep(500);
      if (dead) return;

      const cy = window.innerHeight * 0.52;
      const stops = [window.innerWidth / 2 - 100, window.innerWidth / 2 + 60];
      const colors = ["#4fe3b0", "#ff9ecb"];
      const crew = colors.map(cursor);
      crew.forEach((c, i) => put(c, i ? window.innerWidth + 80 : -80, cy));
      // phones only: parachute in from the top
      const parachute = async (c, i) => {
        const chute = document.createElement("span");
        chute.textContent = "🪂";
        chute.style.cssText = "position:absolute;left:2px;bottom:80%;font-size:34px";
        c.append(chute);
        put(c, stops[i], -90);
        await sleep(i * 250);
        await tween(1400, (t) => {
          const sway = Math.sin(t * Math.PI * 3) * (1 - t);
          put(c, stops[i] + sway * 45, -90 + (cy + 90) * smooth(t), sway * 25);
        });
        chute.remove();
        puff(stops[i] - 8, cy + 30);
        puff(stops[i] + 20, cy + 30);
        await tween(500, (t) => put(c, stops[i], cy - Math.abs(Math.sin(t * Math.PI * 2)) * 22 * (1 - t)));
      };

      const onPhone = window.innerWidth < 700;
      await Promise.all(crew.map((c, i) => (onPhone ? parachute(c, i) : rushIn(c, i ? -1 : 1, stops[i], cy))));

      // the bubble sits above whoever is speaking
      const talk = make("talk tail");
      const chat = [
        [0, "They gone? 👀"],
        [1, "Yep 🙈"],
        [0, "Fix it, quietly 🤫"],
      ];
      for (const [who, message] of chat) {
        talk.textContent = `${["Bolt", "Nova"][who]}: ${message}`;
        talk.style.background = colors[who];
        talk.style.setProperty("--tail", colors[who]);
        talk.style.left = `${Math.min(window.innerWidth - 130, Math.max(130, stops[who] + 20))}px`;
        talk.style.top = `${cy - 14}px`;
        crew[who].firstChild.animate(
          [0, -14, 14, -10, 10, 0].map((x) => ({ translate: `${x}px 0` })),
          { duration: 700, easing: "ease-in-out" }
        );
        await sleep(1100);
      }
      talk.remove();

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
        await tween(2200, (t) => {
          el.style.rotate = `${from * (1 - smooth(t))}deg`;
          put(c, ...grip());
        });
        el.style.rotate = "";
        delete el.dataset.tilt;
        [x, y] = grip();
        const exit = i ? window.innerWidth + 60 : -60;
        const gx = x;
        await tween(900, (t) => put(c, gx + (exit - gx) * smooth(t), y));
        c.remove();
      }));

      if (!dead) {
        setGreeting(true);
        window.dispatchEvent(new Event("catch:start"));
      }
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