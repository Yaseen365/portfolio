"use client";
import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // phones already scroll smoothly by themselves
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.05, // lower is glidier, higher is snappier
      virtualScroll: () => !document.documentElement.classList.contains("booting"),
    });

    // drop any leftover momentum before the agent takes over
    const settle = () => lenis.scrollTo(window.scrollY, { immediate: true, force: true });
    window.addEventListener("agent:go", settle);

    return () => {
      window.removeEventListener("agent:go", settle);
      lenis.destroy();
    };
  }, []);

  return null;
}