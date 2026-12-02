"use client";
import { useEffect } from "react";

// Page-wide motion: reveal on scroll, 3D tilt with moving highlight, count-up numbers,
// header shadow once scrolled. Everything is skipped when the visitor asks for reduced motion.
export default function Effects() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;
    const offs: (() => void)[] = [];

    const onScroll = () => root.classList.toggle("scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    offs.push(() => window.removeEventListener("scroll", onScroll));

    // Reveal on scroll.
    const reveal = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); reveal.unobserve(e.target); }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    document.querySelectorAll("[data-reveal]").forEach((el) => (reduce ? el.classList.add("in") : reveal.observe(el)));
    offs.push(() => reveal.disconnect());

    // Count-up numbers.
    const fmt = new Intl.NumberFormat("en-US");
    const counters = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        counters.unobserve(e.target);
        const el = e.target as HTMLElement;
        const end = Number(el.dataset.count);
        if (reduce) { el.textContent = fmt.format(end); continue; }
        const t0 = performance.now(), dur = 1600;
        const tick = (now: number) => {
          const p = Math.min(1, (now - t0) / dur), eased = 1 - Math.pow(1 - p, 4);
          el.textContent = fmt.format(Math.round(end * eased));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }, { threshold: 0.6 });
    document.querySelectorAll("[data-count]").forEach((el) => counters.observe(el));
    offs.push(() => counters.disconnect());

    // 3D tilt + specular highlight following the pointer.
    if (!reduce && window.matchMedia("(hover: hover)").matches) {
      document.querySelectorAll<HTMLElement>("[data-tilt]").forEach((el) => {
        const move = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          el.style.setProperty("--rx", `${(0.5 - y) * 9}deg`);
          el.style.setProperty("--ry", `${(x - 0.5) * 11}deg`);
          el.style.setProperty("--mx", `${x * 100}%`);
          el.style.setProperty("--my", `${y * 100}%`);
          el.classList.add("tilting");
        };
        const leave = () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); el.classList.remove("tilting"); };
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerleave", leave);
        offs.push(() => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); });
      });
    }

    // Parallax layers.
    if (!reduce) {
      const layers = [...document.querySelectorAll<HTMLElement>("[data-parallax]")];
      let raf = 0;
      const update = () => {
        raf = 0;
        const vh = window.innerHeight;
        for (const el of layers) {
          const r = el.getBoundingClientRect();
          const k = Number(el.dataset.parallax) || 0.1;
          el.style.setProperty("--py", `${((r.top + r.height / 2 - vh / 2) * -k).toFixed(1)}px`);
        }
      };
      const req = () => { if (!raf) raf = requestAnimationFrame(update); };
      update();
      window.addEventListener("scroll", req, { passive: true });
      window.addEventListener("resize", req);
      offs.push(() => { window.removeEventListener("scroll", req); window.removeEventListener("resize", req); cancelAnimationFrame(raf); });
    }

    return () => offs.forEach((f) => f());
  }, []);
  return null;
}
