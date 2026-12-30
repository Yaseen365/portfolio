"use client";
import { useEffect, useRef, useState } from "react";

export default function ProjectCard({ project, open, onToggle }) {
  const ref = useRef(null);
  const [count, setCount] = useState(0);
  const [visible, setVisible] = useState(false);
  const total = project.details.length;

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.2 }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open || !visible || count >= total) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setCount(calm ? total : count + 1), 22);
    return () => clearTimeout(timer);
  }, [open, visible, count, total]);

  return (
    <button ref={ref} className={open ? "card open" : "card"} aria-expanded={open} onClick={onToggle}>
      <b>{project.title}</b>
      {open ? (
        <span className={count < total ? "more typing" : "more"}>
          {project.details.slice(0, count)}
        </span>
      ) : (
        <span>Click to open</span>
      )}
    </button>
  );
}