"use client";

import { useState, useEffect, useRef } from "react";

/* 画面に入ると数字がカウントアップするアニメ。prefers-reduced-motion では即値。 */
export function CountUp({ value, dur = 1200, suffix = "" }: { value: number; dur?: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(value); return; }
      let raf: number;
      const start = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / dur);
        const e = 1 - Math.pow(1 - p, 3);
        setN(Math.round(value * e));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      const safety = setTimeout(() => setN(value), dur + 400);
      return () => { cancelAnimationFrame(raf); clearTimeout(safety); };
    }, { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, [value, dur]);

  return (
    <span ref={ref} style={{ fontVariantNumeric: "tabular-nums" }}>
      {n.toLocaleString("ja-JP")}
      {suffix && <span style={{ fontSize: ".5em", fontWeight: 800, marginLeft: 2, color: "#bfe1ea" }}>{suffix}</span>}
    </span>
  );
}
