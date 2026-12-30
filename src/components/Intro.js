"use client";
import { useEffect, useRef, useState } from "react";

const COLORS = ["#4fe3b0", "#ffd23f", "#ff9ecb", "#5ecbff"];
const at = (x, y) => `translate(${x}px, ${y}px)`;
const pace = (dx, dy) => 600 + Math.hypot(dx, dy) * 0.7;
const centre = (el) => {
  const r = el.getBoundingClientRect();
  return [r.x + r.width / 2, r.y + r.height / 2];
};

export default function Intro() {
  const [running, setRunning] = useState(true);
  const skip = useRef(() => {});

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setRunning(false);
      return;
    }

    let dead = false;
    const anims = [];
    const root = document.documentElement;
    const w = window.innerWidth, h = window.innerHeight;
    const layer = document.createElement("div");
    document.body.append(layer);
    root.classList.add("booting");
    window.scrollTo(0, 0);
    setRunning(true);

    const letters = [...document.querySelectorAll("h1 span")].filter((s) => s.textContent.trim());
    const blocks = [...document.querySelectorAll("nav, header > p:not([role]), .loop, #chat, .chips")];

    const check = () => { if (dead) throw new Error("stopped"); };
    const sleep = async (ms) => { await new Promise((r) => setTimeout(r, ms)); check(); };
    const run = async (el, frames, options) => {
      check();
      const anim = el.animate(frames, { fill: "forwards", easing: "ease-in-out", ...options });
      anims.push(anim);
      await anim.finished;
    };

    const cursor = (color, size, x, y) => {
      const c = document.createElement("div");
      c.className = "crew";
      c.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 28 28"><path d="M3 2l18 9-8 2-3 8z" fill="${color}" stroke="#fff" stroke-width="0.8" stroke-linejoin="round"/></svg>`;
      c.style.transform = at(x, y);
      layer.append(c);
      return c;
    };
    const fly = async (c, x, y, ms, delay = 0) => {
      await run(c, [{ transform: c.style.transform }, { transform: at(x, y) }], { duration: ms, delay });
      c.style.transform = at(x, y);
    };
    const drag = async (c, el, d) => {
      const [x, y] = centre(el);
      const [cx, cy] = new DOMMatrix(c.style.transform).transformPoint ? [new DOMMatrix(c.style.transform).e, new DOMMatrix(c.style.transform).f] : [0, 0];
      await fly(c, x, y, pace(x - cx, y - cy));
      const ms = pace(d.x, d.y);
      await Promise.all([
        run(el, [{ transform: el.style.transform }, { transform: `translate(0px, 0px) rotate(${el.dataset.tilt || 0}deg)` }], { duration: ms }),
        fly(c, x - d.x, y - d.y, ms),
      ]);
      el.style.transform = el.dataset.tilt ? `rotate(${el.dataset.tilt}deg)` : "";
    };
    const move = (el, d) => {
      el.style.transform = `translate(${d.x}px, ${d.y}px) rotate(${d.r}deg)`;
    };

    async function huddle() {
      const bx = w / 2, by = h * 0.52 - 80;
      const count = w < 700 ? 10 : 14, per = count / 2;
      const boss = cursor("#8f7cff", 61, bx, -100);
      const squad = Array.from({ length: count }, (_, i) =>
        cursor(COLORS[i % 4], 34, i % per < per / 2 ? -60 : w + 60, h * (0.3 + Math.random() * 0.6))
      );
      await Promise.all([
        fly(boss, bx - 10, by, 1100),
        ...squad.map((c, i) => {
          const row = Math.floor(i / per);
          const angle = ((32 + ((i % per) * 116) / (per - 1)) * Math.PI) / 180;
          const radius = 130 + row * 48;
          const spread = Math.min(1.5, (w / 2 - 30) / 175);
          return fly(c, bx - Math.cos(angle) * radius * spread - 6, by + Math.sin(angle) * radius, 1100);
        }),
      ]);
      await sleep(1000);

      const talk = document.createElement("div");
      talk.className = "talk";
      layer.append(talk);
      const lines = [
        ["Boss", "Team, look at this mess! 😳"],
        ["Squad", "What do we do? 🤔"],
        ["Boss", "Rule number one… ☝️"],
        ["Squad", "Obey the master! 👑"],
      ];
      for (const [who, message] of lines) {
        talk.textContent = `${who}: ${message}`;
        talk.style.left = `${bx}px`;
        talk.style.top = `${who === "Boss" ? by - 34 : by + 225}px`;
        talk.style.background = who === "Boss" ? "#8f7cff" : "#4fe3b0";
        const speakers = who === "Boss" ? [boss] : squad;
        speakers.forEach((c, i) =>
          c.firstChild.animate(
            [{ translate: "0 0" }, { translate: "0 -18px" }, { translate: "0 0" }],
            { duration: 450, delay: i * 40, easing: "ease-in-out" }
          )
        );
        await sleep(1500);
      }
      layer.replaceChildren();
    }

    function finish() {
      dead = true;
      anims.forEach((a) => a.cancel());
      layer.remove();
      root.classList.remove("booting");
      [...letters, ...blocks].forEach((el) => { el.style.transform = ""; el.style.opacity = ""; });
    }
    const end = (skipped) => {
      finish();
      setRunning(false);
      window.dispatchEvent(new CustomEvent("intro:done", { detail: { skipped } }));
    };
    skip.current = () => end(true);
    const onKey = (e) => { if (e.key === "Escape" && !dead) end(true); };
    window.addEventListener("keydown", onKey);

    async function play() {
      try {
        const offsets = letters.map(() => ({
          x: (Math.random() - 0.5) * w * 0.4,
          y: (Math.random() - 0.3) * h * 0.45,
          r: (Math.random() - 0.5) * 140,
        }));
        letters.forEach((el, i) => move(el, offsets[i]));
        blocks.forEach((el) => { el.style.opacity = "0"; });

        await huddle();
        letters[letters.length - 1].dataset.tilt = 14;
        document.getElementById("chat").dataset.tilt = 4;

        const away = blocks.map((el) => {
          const r = el.getBoundingClientRect();
          const sides = [
            { x: -r.right - 30, y: 0 },
            { x: w - r.left + 30, y: 0 },
            { x: 0, y: -r.bottom - 30 },
            { x: 0, y: h - r.top + 30 },
          ];
          return { ...sides[Math.floor(Math.random() * 4)], r: 0 };
        });
        blocks.forEach((el, i) => { move(el, away[i]); el.style.opacity = ""; });

        const nameCrew = letters.map(async (el, i) => {
          const c = cursor(COLORS[i % 4], 34, i % 2 ? w + 40 : -40, Math.random() * h);
          await sleep(i * 120);
          await drag(c, el, offsets[i]);
          await fly(c, i % 2 ? w + 60 : -60, Math.random() * h, 900);
        });
        const blockCrew = [0, 1, 2].map(async (j) => {
          const c = cursor(COLORS[j], 40, j === 1 ? w + 40 : -40, h * (0.2 + j * 0.3));
          for (let i = j; i < blocks.length; i += 3) await drag(c, blocks[i], away[i]);
          await fly(c, j === 1 ? w + 60 : -60, h * 0.5, 900);
        });
        await Promise.all([...nameCrew, ...blockCrew]);
        end(false);
      } catch {
        // skipped
      }
    }
    play();

    return () => {
      finish();
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return running ? (
    <button className="skip" onClick={() => skip.current()}>Skip intro (Esc)</button>
  ) : null;
}