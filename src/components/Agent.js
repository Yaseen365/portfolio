"use client";
import { useEffect, useRef, useState } from "react";

function TypedText({ text }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (count >= text.length) return;
    const timer = setTimeout(() => setCount(count + 1), 40);
    return () => clearTimeout(timer);
  }, [count, text]);

  return <span className="typing">{text.slice(0, count)}</span>;
}

export default function Agent() {
  const cursor = useRef(null);
  const [phase, setPhase] = useState("idle");
  const [steps, setSteps] = useState([]);
  const stopRef = useRef(() => {});

  useEffect(() => {
    let run = 0;
    let acting = false;
    let finished = false;
    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

    const ease = (t) => 0.5 - Math.cos(Math.PI * t) / 2;
    const check = (id) => { if (id !== run) throw new Error("stopped"); };
    const wait = async (ms, id) => {
      await new Promise((resolve) => setTimeout(resolve, ms));
      check(id);
    };
    const tween = (ms, update, id) =>
      new Promise((resolve, reject) => {
        const start = performance.now();
        (function frame(now) {
          if (id !== run) return reject(new Error("stopped"));
          const t = Math.min(1, Math.max(0, (now - start) / ms));
          update(ease(t));
          if (t < 1) requestAnimationFrame(frame);
          else resolve();
        })(start);
      });

    const place = () => { cursor.current.style.transform = `translate(${pos.x}px, ${pos.y}px)`; };
    const move = (el, id) => {
      const r = el.getBoundingClientRect();
      const sx = pos.x, sy = pos.y;
      const dx = r.x + r.width / 2 - sx, dy = r.y + r.height / 2 - sy;
      return tween(600 + Math.hypot(dx, dy) * 0.7, (t) => {
        pos.x = sx + dx * t;
        pos.y = sy + dy * t - Math.sin(t * Math.PI) * 50;
        place();
      }, id);
    };
    const glide = (y, id) => {
      const from = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const to = Math.max(0, Math.min(y, max));
      return tween(500 + Math.abs(to - from) * 0.5, (t) => window.scrollTo(0, from + (to - from) * t), id);
    };
    const click = () =>
      cursor.current.querySelector("path").animate(
        [{ scale: 1 }, { scale: 0.6 }, { scale: 1 }],
        { duration: 300, easing: "ease-in-out" }
      );
    const log = (step) => setSteps((list) => [...list, step]);

    function stop() {
      finished = false;
      run++;
      acting = false;
      setPhase("idle");
      document.documentElement.classList.remove("agent-on");
    }
    stopRef.current = stop;

    async function go({ detail: { key, text } }) {
      stop();
      const id = run;
      try {
        setSteps([]);
        setPhase("saying");
        await wait(2200, id);

        acting = true;
        setPhase("acting");
        document.documentElement.classList.add("agent-on");
        place();
        log(`intent("${key}")`);
        await wait(600, id);
        await glide(0, id);

        const link = document.querySelector(`nav a[href="#${key}"]`);
        log(`find("${key}")`);
        await move(link, id);
        log("click()");
        click();
        await wait(400, id);

        const section = document.getElementById(key);
        log("scroll_to()");
        await glide(section.getBoundingClientRect().top + window.scrollY, id);

        if (key === "projects") {
          const index = /\b(2|two|second)\b/i.test(text) ? 1 : /\b(3|three|third)\b/i.test(text) ? 2 : 0;
          const card = document.querySelectorAll(".card")[index];
          const r = card.getBoundingClientRect();
          await glide(window.scrollY + r.top - (window.innerHeight - r.height) / 2, id);
          log("open_card()");
          await move(card, id);
          click();
          if (!card.classList.contains("open")) card.click();
          await wait(300, id);
        }

        log("Done. The mouse is yours.");
        await wait(500, id);

        // give the mouse back, but keep the terminal open
        acting = false;
        finished = true;
        document.documentElement.classList.remove("agent-on");
        setPhase("done");

        await wait(3000, id);
        stop();
      } catch {
        // cancelled by the visitor
      }
    }

    const track = (e) => { if (!acting) { pos.x = e.clientX; pos.y = e.clientY; } };
    const onKey = (e) => { if (e.key === "Escape") stop(); };
    const interrupt = () => { if (!finished) stop(); };

    window.addEventListener("agent:go", go);
    window.addEventListener("pointermove", track);
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", interrupt, { passive: true });
    window.addEventListener("touchstart", interrupt, { passive: true });

    return () => {
      stop();
      window.removeEventListener("agent:go", go);
      window.removeEventListener("pointermove", track);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", interrupt);
      window.removeEventListener("touchstart", interrupt);
    };
  }, []);

  return (
    <>
      {phase === "saying" && (
        <div className="say" role="status">
          <TypedText text="Relax, let me take you there." />
        </div>
      )}
      {phase === "acting" && <div className="glow" />}
      {(phase === "acting" || phase === "done") && (
        <div className="log">
          {steps.map((step, i) => <div key={i}>› {step}</div>)}
          <button onClick={() => stopRef.current()}>
            {phase === "done" ? "Close" : "Stop (Esc)"}
          </button>
        </div>
      )}
      <svg ref={cursor} className="agent" width="46" height="46" viewBox="0 0 28 28" aria-hidden="true">
        <path d="M5 3.8Q3 3 3.8 5L9.6 19.6Q10.5 21.6 11.4 19.6L13.3 14.4Q13.6 13.6 14.4 13.3L19.6 11.4Q21.6 10.5 19.6 9.6Z" fill="#8f7cff" stroke="#fff" strokeWidth="0.8" strokeLinejoin="round" />
        <rect x="16" y="-14" width="52" height="13" rx="6.5" fill="#fff" />
        <text x="42" y="-4.8" textAnchor="middle" fontSize="8" fontWeight="700" fill="#0c0d16">follow me</text>
      </svg>
    </>
  );
}