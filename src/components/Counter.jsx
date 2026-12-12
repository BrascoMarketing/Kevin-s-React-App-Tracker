import { useEffect, useRef, useState } from "react";

const formatter = new Intl.NumberFormat("en-US");

export default function Counter({ value }) {
  const [display, setDisplay] = useState(() =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ? value : 0
  );
  const current = useRef(display);

  useEffect(() => {
    const start = current.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame;
    function finish() {
      cancelAnimationFrame(frame);
      current.current = value;
      setDisplay(value);
    }
    if (motion.matches || start === value) {
      finish();
      return;
    }
    const time = performance.now();
    function tick(now) {
      const progress = Math.max(0, (now - time) / 650);
      if (progress >= 1) return finish();
      const next = value + (start - value) * (1 - progress) ** 3;
      current.current = start < value ? Math.floor(next) : Math.ceil(next);
      setDisplay(current.current);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    motion.addEventListener("change", finish);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", finish);
    };
  }, [value]);

  return (
    <span className="tabular-nums">
      <span aria-hidden="true">{formatter.format(display)}</span>
      <span className="sr-only">{formatter.format(value)}</span>
    </span>
  );
}
