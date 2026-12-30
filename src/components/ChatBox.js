"use client";
import { useEffect, useRef, useState } from "react";
import { findIntent } from "@/lib/intents";
import { cursorSvg } from "@/lib/cursor";

const suggestions = [
  "Show me your projects",
  "Tell me about your experience",
  "What are your skills?",
  "How can I contact you?",
];

const at = (x, y) => `translate(${x}px, ${y}px)`;

export default function ChatBox() {
  const [text, setText] = useState("");
  const [reply, setReply] = useState("");
  const input = useRef(null);
  const button = useRef(null);
  const job = useRef(null);

  // remove the helper cursor and anything it is carrying
  function cancel() {
    if (!job.current) return;
    job.current.dead = true;
    job.current.nodes.forEach((n) => n.remove());
    job.current = null;
  }

  useEffect(() => {
    window.addEventListener("scroll", cancel, { passive: true });
    return () => {
      window.removeEventListener("scroll", cancel);
      cancel();
    };
  }, []);

  // trash whatever is in the box, then deliver the suggestion (if there is one)
  async function run(suggestion, chip) {
    cancel();
    setReply("");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setText(suggestion);
    const old = text;

    const current = { dead: false, nodes: [], text: suggestion };
    job.current = current;

    const move = async (el, frames, duration, easing = "cubic-bezier(.45,0,.25,1)") => {
      if (current.dead) throw new Error("stopped");
      const anim = el.animate(frames.map((transform) => ({ transform })), { duration: duration * 0.6, easing, fill: "forwards" });
      await anim.finished;
      el.style.transform = frames[frames.length - 1];
      anim.cancel();
      if (current.dead) throw new Error("stopped");
    };

    const box = input.current.getBoundingClientRect();
    const go = button.current.getBoundingClientRect();
    const first = old ? box : chip.getBoundingClientRect();
    const side = first.x + first.width / 2 < window.innerWidth / 2 ? -60 : window.innerWidth + 20;

    const add = (el) => {
      document.body.append(el);
      current.nodes.push(el);
      return el;
    };

    const helper = document.createElement("div");
    helper.className = "crew";
    helper.dataset.tilt = "0"; // pauses random mishaps while it works
    helper.innerHTML = cursorSvg("#4fe3b0", 40);
    helper.style.transform = at(side, first.y + first.height / 2 + 60);
    add(helper);

        async function discard() {
      const bin = document.createElement("div");
      bin.className = "bin";
        bin.innerHTML = `<svg width="52" height="62" viewBox="0 0 52 62">
        <defs><linearGradient id="binfill" x1="0" x2="1">
          <stop offset="0" stop-color="#b3a6ff" /><stop offset="0.5" stop-color="#8f7cff" /><stop offset="1" stop-color="#5a48c9" />
        </linearGradient></defs>
        <ellipse cx="26" cy="59" rx="18" ry="3" fill="#0008" />
        <path d="M9 20h34l-3.5 34q-.5 5-5.5 5H18q-5 0-5.500-5Z" fill="url(#binfill)" />
        <path d="M18 28l1.500 23M26 28v23M34 28l-1.500 23" stroke="#fff" stroke-opacity="0.45" stroke-width="3" stroke-linecap="round" />
        <g class="lid" style="transform-origin: 6px 18px">
          <path d="M20 12V9q0-3 3-3h6q3 0 3 3v3" fill="none" stroke="#b3a6ff" stroke-width="3" />
          <rect x="5" y="11" width="42" height="8" rx="4" fill="url(#binfill)" />
          <path d="M10 13.500h24" stroke="#fff" stroke-opacity="0.5" stroke-width="2" stroke-linecap="round" />
        </g>
      </svg>`;
      // left of the box if there is room, otherwise just below it
      const form = input.current.form.getBoundingClientRect();
      const bx = 10;
      const by = form.left >= 66 ? form.y + 3 : form.bottom + 6;
      bin.style.top = `${by}px`;
      bin.style.transform = at(-70, 0);
      add(bin);
      const lid = bin.querySelector(".lid");
      const swing = (from, to) =>
        lid.animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${to}deg)` }],
          { duration: 140, easing: "ease-in-out", fill: "forwards" }).finished;

      // slide out from behind the left edge while the cursor heads to the text
      const grab = [box.x + 60, box.y + box.height / 2];
      await Promise.all([
        move(bin, [at(-70, 0), at(bx, 0)], 500),
        move(helper, [helper.style.transform, at(...grab)], 600),
      ]);

      const scrap = document.createElement("span");
      scrap.className = "carried scrap";
      scrap.textContent = old;
      Object.assign(scrap.style, { left: `${box.x + 12}px`, top: `${box.y + 12}px` });
      add(scrap);
      setText("");

      // hover above the bin, keeping the whole text on screen
      const w = scrap.offsetWidth;
      const h = scrap.offsetHeight;
      const dx = Math.max(6, bx + 24 - w / 2) - (box.x + 12);
      const dy = by - h - 14 - (box.y + 12);
      await Promise.all([
        move(helper, [at(...grab), at(grab[0] + dx, grab[1] + dy)], 700),
        move(scrap, [at(0, 0), at(dx, dy)], 700),
      ]);

    await swing(0, -70);
    const drop = `${at(bx + 24 - w / 2 - (box.x + 12), by + 30 - h / 2 - (box.y + 12))} scale(0.05) rotate(-200deg)`;
    await move(scrap, [at(dx, dy), drop], 450, "ease-in");
    scrap.remove();
    await swing(-70, 0);
    bin.animate([{ rotate: "0deg" }, { rotate: "-8deg" }, { rotate: "8deg" }, { rotate: "0deg" }], { duration: 200 });
    await new Promise((r) => setTimeout(r, 120));
    await move(bin, [at(bx, 0), at(-70, 0)], 450);
    bin.remove();
    }

    try {
            // same suggestion again: pick it up, brake halfway, complain and put it back
      if (suggestion && suggestion === old) {
        const from = chip.getBoundingClientRect();
        const grab = [from.x + from.width / 2, from.y + from.height / 2];
        await move(helper, [helper.style.transform, at(...grab)], 700);

        const copy = chip.cloneNode(true);
        copy.className = "carried";
        Object.assign(copy.style, { left: `${from.x}px`, top: `${from.y}px`, width: `${from.width}px`, height: `${from.height}px` });
        add(copy);

        // stop just short of the box
        const dx = (box.x + 8 - from.x) * 0.6;
        const dy = (box.y + box.height / 2 - from.height / 2 - from.y) * 0.6;
        const stop = at(grab[0] + dx, grab[1] + dy);
        await Promise.all([
          move(helper, [at(...grab), stop], 700, "cubic-bezier(.3,.6,.3,1)"),
          move(copy, [at(0, 0), at(dx, dy)], 700, "cubic-bezier(.3,.6,.3,1)"),
        ]);

        const face = document.createElement("span");
        face.className = "tag nudge";
        face.textContent = "Oh, it’s still there 😒";
        face.style.marginBottom = "20px";
        helper.append(face);
        await new Promise((r) => setTimeout(r, 1500));
        face.remove();

        // back where it came from
        await Promise.all([
          move(helper, [stop, at(...grab)], 800),
          move(copy, [at(dx, dy), at(0, 0)], 800),
        ]);
        copy.remove();
        await move(helper, [at(...grab), at(side, grab[1] + 60)], 700);
        return cancel();
      }

      if (old) await discard();
      if (!suggestion) {
        await move(helper, [helper.style.transform, at(window.innerWidth + 20, box.y)], 700);
        return cancel();
      }

      const from = chip.getBoundingClientRect();
      const grab = [from.x + from.width / 2, from.y + from.height / 2];
      await move(helper, [helper.style.transform, at(...grab)], 700);

      const copy = chip.cloneNode(true);
      copy.className = "carried";
      Object.assign(copy.style, { left: `${from.x}px`, top: `${from.y}px`, width: `${from.width}px`, height: `${from.height}px` });
      add(copy);

      // keep the copy under the cursor while both travel to the box
      const dx = box.x + 8 - from.x;
      const dy = box.y + box.height / 2 - from.height / 2 - from.y;
      await Promise.all([
        move(helper, [at(...grab), at(grab[0] + dx, grab[1] + dy)], 800),
        move(copy, [at(0, 0), at(dx, dy)], 800),
      ]);
      copy.remove();
      setText(suggestion);

      // one loop around the Go button
      const cx = go.x + go.width / 2 - 8;
      const cy = go.y + go.height / 2 - 8;
      const rx = go.width / 2 + 16;
      const ry = go.height / 2 + 16;
      const loop = Array.from({ length: 25 }, (_, i) => {
        const a = -Math.PI / 2 + (i / 24) * Math.PI * 2;
        return at(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
      });
      await move(helper, [helper.style.transform, loop[0]], 500);
      await move(helper, loop, 1100, "linear");

      const tag = document.createElement("span");
      tag.className = "tag nudge";
      tag.textContent = "C’mon, let’s go! 🚀";
      helper.append(tag);
      await new Promise((r) => setTimeout(r, 2200));
      tag.remove();
      await move(helper, [helper.style.transform, at(window.innerWidth + 20, cy)], 700);
      cancel();
    } catch {
      // cancelled by the visitor
    }
  }

  function ask(e) {
    e.preventDefault();
    // if Go is pressed mid-delivery, use the suggestion being carried
    const query = job.current?.text ?? text;
    cancel();
    setText(query);
    const key = findIntent(query);
    if (!key) return setReply("Try asking about projects, experience, skills or contact.");
    setReply("");
    window.dispatchEvent(new CustomEvent("agent:go", { detail: { key, text: query } }));
  }

  return (
    <>
      <form id="chat" onSubmit={ask}>
        <input
          ref={input}
          value={text}
          onChange={(e) => { cancel(); setText(e.target.value); }}
          placeholder="What would you like to see?"
          aria-label="What would you like to see?"
        />
        {text && (
          <button type="button" className="clear" aria-label="Clear text" onClick={() => run("")}>✕</button>
        )}
        <button ref={button}>Go</button>
      </form>
      <div className="chips">
        <span>Try one of these</span>
        {suggestions.map((s) => (
          <button key={s} type="button" onClick={(e) => run(s, e.currentTarget)}>{s}</button>
        ))}
      </div>
      <p role="status">{reply}</p>
    </>
  );
}