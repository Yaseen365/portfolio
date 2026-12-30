"use client";
import { useEffect, useRef, useState } from "react";

export default function Agent() {
  const cursor = useRef(null);
  const [phase, setPhase] = useState("idle");
  const [steps, setSteps] = useState([]);
  const stopRef = useRef(() => {});

  useEffect(() => {
    let run = 0;
    let acting = false;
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
        await wait(1500, id);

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
          await wait(2000, id);
        }

        log("Done. The mouse is yours.");
        await wait(1200, id);
        stop();
      } catch {
        // cancelled by the visitor
      }
    }

    const track = (e) => { if (!acting) { pos.x = e.clientX; pos.y = e.clientY; } };
    const onKey = (e) => { if (e.key === "Escape") stop(); };

    window.addEventListener("agent:go", go);
    window.addEventListener("pointermove", track);
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });

    return () => {
      stop();
      window.removeEventListener("agent:go", go);
      window.removeEventListener("pointermove", track);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
    };
  }, []);

  return (
    <>
      {phase === "saying" && <div className="say" role="status">Relax, let me take you there.</div>}
      {phase === "acting" && (
        <>
          <div className="glow" />
          <div className="log">
            {steps.map((step, i) => <div key={i}>› {step}</div>)}
            <button onClick={() => stopRef.current()}>Stop (Esc)</button>
          </div>
        </>
      )}
      <svg ref={cursor} className="agent" width="34" height="34" viewBox="0 0 28 28" aria-hidden="true">
        <path d="M3 2l18 9-8 2-3 8z" fill="#8f7cff" stroke="#fff" strokeWidth="0.8" strokeLinejoin="round" />
      </svg>
    </>
  );
}