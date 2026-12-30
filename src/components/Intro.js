"use client";
import { useEffect, useRef, useState } from "react";
import { cursorSvg } from "@/lib/cursor";

const SEEN = "intro-seen";
const COLORS = ["#4fe3b0", "#ffd23f", "#ff9ecb", "#5ecbff"];
const TOOLS = ["🔧", "🔨", "🧲", "📏", "🪛", "🧰"];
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
    const root = document.documentElement;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try { seen = sessionStorage.getItem(SEEN) === "1"; } catch {}

    if (calm || seen) {
      root.classList.add("bg-on");
      root.classList.remove("preboot");
      setRunning(false);
      // the ball game and mishaps wait for this signal
      window.dispatchEvent(new CustomEvent("intro:done", { detail: { skipped: true } }));
      return;
    }

    let dead = false;
    const anims = [];
    const w = window.innerWidth, h = window.innerHeight;
    const layer = document.createElement("div");
    const glow = document.createElement("div");
    glow.className = "glow";
    layer.append(glow);
    document.body.append(layer);
    root.classList.add("booting");
    root.classList.remove("bg-on");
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

    const cursor = (color, size, x, y, tag) => {
      const c = document.createElement("div");
      c.className = "crew";
      c.innerHTML = cursorSvg(color, size);
      if (tag) {
        const label = document.createElement("span");
        label.className = "tag";
        label.textContent = tag;
        label.style.background = color;
        c.append(label);
      }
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
      const now = new DOMMatrix(c.style.transform);
      await fly(c, x, y, pace(x - now.e, y - now.f));
      el.classList.add("held");
      const ms = pace(d.x, d.y);
      const tilt = el.dataset.tilt || 0;
      await Promise.all([
        run(el, [{ transform: el.style.transform }, { transform: `translate(0px, 0px) rotate(${tilt}deg)` }], { duration: ms }),
        fly(c, x - d.x, y - d.y, ms),
      ]);
      el.classList.remove("held");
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
      await sleep(600);

      const talk = document.createElement("div");
      talk.className = "talk";
      layer.append(talk);
      const lines = [
        ["Boss", "Team, look at this mess! 😳"],
        ["Squad", "What do we do? 🤔"],
        ["Boss", "Grab your tools… 🧰"],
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
        await sleep(1100);
      }
      talk.remove();

      // everyone goes back to the sides to fetch tools
      await Promise.all([
        fly(boss, bx, -120, 900),
        ...squad.map((c, i) => fly(c, i % per < per / 2 ? -80 : w + 80, h * (0.3 + Math.random() * 0.5), 900, i * 35)),
      ]);
      boss.remove();
      squad.forEach((c) => c.remove());
      await sleep(500);
    }

    async function powerOn() {
      const x = w * 0.76, y = h * 0.4;
      const c = cursor("#8f7cff", 48, w + 80, h * 0.8, "⚡ power on");
      run(glow, [{ opacity: 1 }, { opacity: 0 }], { duration: 900 }).catch(() => {});
      await fly(c, x, y, 1200);
      await sleep(250);
      await run(c.firstChild, [{ scale: 1 }, { scale: 0.65 }, { scale: 1 }], { duration: 300 });
            const reach = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
      const spawn = (css, frames, options) => {
        const el = document.createElement("div");
        el.className = "burst";
        el.style.cssText = `position:fixed;left:${x}px;top:${y}px;border-radius:50%;pointer-events:none;z-index:29;${css}`;
        layer.append(el);
        anims.push(el.animate(frames, { fill: "both", ...options }));
      };

      // soft flash at the click
      spawn(
        "width:520px;height:520px;margin:-260px;background:radial-gradient(circle,#fff 0,#8f7cffaa 14%,#4fe3b033 40%,transparent 68%)",
        [{ scale: 0.1, opacity: 1 }, { scale: 1.3, opacity: 0 }],
        { duration: 900, easing: "ease-out" }
      );
      // three glowing rings, one after another
      ["#8f7cff", "#4fe3b0", "#ff9ecb"].forEach((color, i) =>
        spawn(
          `width:${reach * 2}px;height:${reach * 2}px;margin:-${reach}px;border:2px solid ${color};box-shadow:0 0 24px ${color},inset 0 0 24px ${color}`,
          [{ scale: 0.01, opacity: 1 }, { scale: 1, opacity: 0 }],
          { duration: 1300, delay: i * 160, easing: "cubic-bezier(.2,.7,.3,1)" }
        )
      );
      // sparks flying out
      for (let i = 0; i < 22; i++) {
        const angle = (i / 22) * Math.PI * 2;
        const far = 90 + Math.random() * 160;
        const color = COLORS[i % 4];
        spawn(
          `width:6px;height:6px;margin:-3px;background:${color};box-shadow:0 0 10px ${color}`,
          [
            { translate: "0px 0px", opacity: 1 },
            { translate: `${Math.cos(angle) * far}px ${Math.sin(angle) * far}px`, opacity: 0, scale: 0.3 },
          ],
          { duration: 800 + Math.random() * 400, easing: "cubic-bezier(.15,.7,.3,1)" }
        );
      }
      // the background spreads out from the click
      const network = document.querySelector(".network");
      anims.push(network.animate(
        [
          { opacity: 1, clipPath: `circle(0px at ${x}px ${y}px)` },
          { opacity: 1, clipPath: `circle(${reach}px at ${x}px ${y}px)` },
        ],
        { duration: 1400, easing: "cubic-bezier(.3,.6,.3,1)" }
      ));
      root.classList.add("bg-on");
      await sleep(1300);
      await fly(c, w + 80, h * 0.2, 1000);
    }

    function finish() {
      dead = true;
      anims.forEach((a) => a.cancel());
      layer.remove();
      root.classList.remove("booting");
      [...letters, ...blocks].forEach((el) => {
        el.style.transform = "";
        el.style.opacity = "";
        el.classList.remove("held");
      });
    }
    const end = (skipped) => {
      finish();
      try { sessionStorage.setItem(SEEN, "1"); } catch {}
      root.classList.add("bg-on");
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
        root.classList.remove("preboot");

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
          const c = cursor(COLORS[i % 4], 34, i % 2 ? w + 40 : -40, Math.random() * h, TOOLS[i % TOOLS.length]);
          await sleep(i * 120);
          await drag(c, el, offsets[i]);
          await fly(c, i % 2 ? w + 60 : -60, Math.random() * h, 900);
        });
        const lines = ["🔨 hammer time", "🧲 magnet ready", "📏 measuring"];
        const blockCrew = [0, 1, 2].map(async (j) => {
          const c = cursor(COLORS[j], 40, j === 1 ? w + 40 : -40, h * (0.2 + j * 0.3), lines[j]);
          for (let i = j; i < blocks.length; i += 3) await drag(c, blocks[i], away[i]);
          await fly(c, j === 1 ? w + 60 : -60, h * 0.5, 900);
        });
        await Promise.all([...nameCrew, ...blockCrew]);
        await powerOn();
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