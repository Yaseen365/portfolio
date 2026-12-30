"use client";
import { useEffect } from "react";
import { cursorSvg } from "@/lib/cursor";

const SPOTS = "h1 span, header > p:not([role]), .loop i, #chat, .chips button, .chips > span, nav a, h2, .card";
const REST = { translate: "0px 0px", rotate: "0deg", scale: "1", opacity: 1, filter: "none" };
const COLORS = ["#4fe3b0", "#ff9ecb", "#ffd23f", "#5ecbff"];

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const smooth = (t) => 0.5 - Math.cos(Math.PI * t) / 2;
const tween = (ms, update) =>
  new Promise((resolve) => {
    const start = performance.now();
    (function frame(now) {
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      update(smooth(t));
      if (t < 1) requestAnimationFrame(frame);
      else resolve();
    })(start);
  });

function mishaps(r) {
  const side = Math.random() < 0.5 ? -1 : 1;
  const small = Math.min(1, 160 / r.width);
  const down = Math.max(0, Math.min(window.innerHeight - r.bottom - 12, rand(120, 260)));
  const up = -Math.min(90, Math.max(0, r.top - 6));
  const once = { duration: 600, easing: "cubic-bezier(.3,1.6,.5,1)", fill: "forwards" };
  const loop = (duration) => ({ duration, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
  const to = (tag, end, options = once) => ({ tag, frames: [REST, { ...REST, ...end }], options });
  const tilt = side * 18 * small;

  return [
    { tag: "🩹 it fell", options: { duration: 1100, fill: "forwards" }, frames: [
      { ...REST, easing: "ease-in" },
      { translate: `0px ${down}px`, rotate: `${tilt}deg`, offset: 0.55, easing: "ease-out" },
      { translate: `0px ${down * 0.75}px`, rotate: `${tilt * 0.7}deg`, offset: 0.75, easing: "ease-in" },
      { translate: `0px ${down}px`, rotate: `${tilt}deg` },
    ] },
    to("🔩 loose", { rotate: `${side * 24 * small}deg` }, loop(800)),
    to("📐 crooked", { translate: `${side * 22}px 8px`, rotate: `${side * 8 * small}deg` }),
    to("🙃 flipped", { rotate: "180deg" }),
    { ...to("↔️ stretch", { scale: "0.35" }), duo: true },
    { ...to("🤏 squeeze", { scale: `${1 + 0.8 * small}` }), duo: true },
    to("🎈 floating", { translate: `0px ${up}px` }, { ...loop(900), fill: "forwards" }),
    to("🫠 squashed", { scale: "1.25 0.35", translate: "0px 14px" }),
    to("🪞 mirrored", { scale: "-1 1" }),
    to("🌀 spinning", { rotate: `${side * 360 * small}deg` }, loop(2200)),
    to("🍮 wobbly", { scale: `${1 + 0.2 * small} ${1 - 0.2 * small}` }, loop(350)),
    to("👻 fading", { opacity: 0.12 }),
    { tag: "📺 glitching", scan: true, options: { duration: 420, iterations: Infinity, easing: "steps(2)" }, frames: [
      { translate: "0px 0px", clipPath: "inset(0 0 0 0)", textShadow: "5px 0 #ff2e88, -5px 0 #2ee6ff" },
      { translate: "9px 0px", clipPath: "inset(12% 0 48% 0)", textShadow: "-8px 0 #ff2e88, 8px 0 #2ee6ff" },
      { translate: "-10px 2px", clipPath: "inset(55% 0 6% 0)", filter: "hue-rotate(120deg)" },
      { translate: "0px 0px", clipPath: "inset(30% 0 30% 0)" },
    ] },
  ];
}

export default function Mishaps() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const jobs = new Set();
    let timer;

    const end = (job) => {
      job.dead = true;
      job.anims.forEach((a) => a.cancel());
      job.nodes.forEach((n) => n.remove());
      jobs.delete(job);
    };

    const node = (job, className) => {
      const el = document.createElement("div");
      el.className = className;
      document.body.append(el);
      job.nodes.push(el);
      return el;
    };

    const agent = (job, x, y) => {
      const el = node(job, "crew");
      const color = pick(COLORS);
      el.innerHTML = cursorSvg(color, 34);
      const tag = document.createElement("span");
      tag.className = "tag";
      tag.style.backgroundColor = color;
      el.append(tag);
      const self = {
        x, y,
        say: (text) => { tag.textContent = text; },
        put: (nx, ny) => { self.x = nx; self.y = ny; el.style.transform = `translate(${nx}px, ${ny}px)`; },
        go: (point) => {
          const sx = self.x, sy = self.y;
          const [px, py] = point();
          return tween(600 + Math.hypot(px - sx, py - sy) * 0.7, (t) => {
            const [tx, ty] = point();
            self.put(sx + (tx - sx) * t, sy + (ty - sy) * t);
          });
        },
      };
      tag.textContent = "👀";
      self.put(x, y);
      return self;
    };

    async function start() {
      const targets = [...document.querySelectorAll(SPOTS)].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width && r.top > 0 && r.bottom < window.innerHeight - 40 && ![...jobs].some((j) => j.el === el);
      });
      if (!targets.length) return;

      const el = pick(targets);
      const job = { el, anims: [], nodes: [], dead: false };
      jobs.add(job);
      const animate = (frames, options) => {
        const a = el.animate(frames, options);
        job.anims.push(a);
        return a;
      };

      const mishap = pick(mishaps(el.getBoundingClientRect()));
      animate(mishap.frames, mishap.options);
      await sleep(rand(1200, 2000));
      if (job.dead) return;

      const box = () => el.getBoundingClientRect();
      const w = window.innerWidth;
      const points = mishap.duo
        ? [
            () => [Math.max(box().left, 10) - 6, box().y + box().height / 2],
            () => [Math.min(box().right, w - 30) - 6, box().y + box().height / 2],
          ]
        : [() => [box().x + box().width / 2 - 5, box().y + box().height / 2 - 4]];
      const edge = (i) => (mishap.duo ? (i ? w + 50 : -50) : points[0]()[0] < w / 2 ? -50 : w + 50);
      const crew = points.map((p, i) => agent(job, edge(i), p()[1] + rand(-80, 120)));
      await Promise.all(crew.map((a, i) => a.go(points[i])));
      if (job.dead) return;
      crew.forEach((a) => a.say(mishap.tag));

      if (mishap.scan) {
        const scan = node(job, "scan");
        scan.innerHTML = "<i></i><b></b>";
        const frame = box();
        await tween(2600, (t) => {
          const b = box();
          Object.assign(scan.style, {
            left: `${frame.left - 8}px`, top: `${b.top - 8}px`,
            width: `${frame.width + 16}px`, height: `${b.height + 16}px`,
          });
          scan.lastChild.textContent = `> patching ${Math.round(t * 100)}%`;
          crew[0].put(frame.left + frame.width * t, b.y + b.height * (0.5 + 0.4 * Math.sin(t * 25)));
          job.anims.forEach((a) => { a.playbackRate = Math.max(0.15, 1 - t); });
        });
        scan.remove();
      } else {
        const now = getComputedStyle(el);
        const from = {
          translate: now.translate === "none" ? REST.translate : now.translate,
          rotate: now.rotate === "none" ? REST.rotate : now.rotate,
          scale: now.scale === "none" ? REST.scale : now.scale,
          opacity: now.opacity,
          filter: now.filter,
        };
        animate([from, REST], { duration: 1500, easing: "ease-in-out", fill: "forwards" });
        await tween(1500, () => crew.forEach((a, i) => a.put(...points[i]())));
      }
      if (job.dead) return;

      job.anims.forEach((a) => a.cancel());
      crew.forEach((a) => a.say(pick(["✅", "😎 easy", "💪 done", "🫡 sorted"])));
      await sleep(400);
      await Promise.all(crew.map((a, i) => {
        const y = a.y;
        return a.go(() => [edge(i), y]);
      }));
      end(job);
    }

    const busy = () =>
      document.hidden ||
      document.querySelector(".say, .talk, .skid, [data-tilt]") ||
      document.documentElement.matches(".booting, .agent-on");

    const schedule = (ms) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (jobs.size < 2 && !busy()) start();
        schedule(rand(10000, 25000));
      }, ms);
    };

    const onIntro = () => schedule(15000);
    const clear = () => jobs.forEach(end);
    window.addEventListener("intro:done", onIntro);
    window.addEventListener("agent:go", clear);

    return () => {
      clearTimeout(timer);
      clear();
      window.removeEventListener("intro:done", onIntro);
      window.removeEventListener("agent:go", clear);
    };
  }, []);

  return null;
}