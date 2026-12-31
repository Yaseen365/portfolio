"use client";
import { useEffect } from "react";
import { cursorSvg } from "@/lib/cursor";

const COLORS = ["#4fe3b0", "#ff9ecb", "#ffd23f", "#5ecbff"];

// agents drag headings and cards in from the sides, the first time each one is seen
export default function Delivery() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const items = [...document.querySelectorAll("section h2, .card")];
    const helpers = new Set();
    let count = 0;

        const deliver = (el, delay) => {
      const fromLeft = count % 2 === 0;
      const color = COLORS[count++ % 4];
      const rect = el.getBoundingClientRect();
      const start = fromLeft ? -rect.right - 60 : window.innerWidth - rect.left + 60;
      // quicker during the takeover, so the main agent isn't kept waiting
      const fast = document.documentElement.classList.contains("agent-on");

      const helper = document.createElement("div");
      helper.className = "crew";
      helper.dataset.tilt = "0"; // pauses random mishaps while it works
      helper.innerHTML = cursorSvg(color, fast ? 28 : 46);
      helper.style.opacity = "0";
      const tag = document.createElement("span");
      tag.className = "tag";
      tag.style.backgroundColor = color;
      tag.textContent = "✊ pulling";
      tag.hidden = fast;
      helper.append(tag);
      document.body.append(helper);
      helpers.add(helper);

      const slide = el.animate(
        [{ translate: `${start}px 0px` }, { translate: "0px 0px" }],
        { duration: fast ? 600 : 1200, delay, easing: "cubic-bezier(.45,0,.25,1)", fill: "backwards" }
      );
      el.style.opacity = "";

      // the cursor stays just ahead of the element, on the side it is pulling towards
      let frame;
      const follow = () => {
        const r = el.getBoundingClientRect();
        const x = fromLeft ? r.right - 10 : r.left - 30;
        helper.style.opacity = "1";
        helper.style.transform = `translate(${x}px, ${r.top + Math.min(r.height / 2, 40)}px)`;
        frame = requestAnimationFrame(follow);
      };
      follow();

      slide.finished.then(async () => {
        cancelAnimationFrame(frame);
        tag.textContent = "👌 there";
        await new Promise((r) => setTimeout(r, fast ? 200 : 600));
        const away = fromLeft ? -window.innerWidth : window.innerWidth;
        await helper.animate(
          [{ translate: "0px 0px" }, { translate: `${away}px 0px` }],
          { duration: 700, easing: "ease-in", fill: "forwards" }
        ).finished;
        helper.remove();
        helpers.delete(helper);
      }).catch(() => cancelAnimationFrame(frame));
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.filter((e) => e.isIntersecting).forEach((e, i) => {
          observer.unobserve(e.target);
          deliver(e.target, i * 100);
        });
      },
      { rootMargin: "0px 0px -5% 0px" }
    );

    items.forEach((el) => {
      el.style.opacity = "0";
      observer.observe(el);
    });

    return () => {
      observer.disconnect();
      items.forEach((el) => { el.style.opacity = ""; });
      helpers.forEach((h) => h.remove());
    };
  }, []);

  return null;
}