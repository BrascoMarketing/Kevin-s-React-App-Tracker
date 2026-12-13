import { memo, useEffect, useRef } from "react";
import { createLandscape } from "../utils/landscape";

function Contours() {
  const canvas = useRef(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element.getContext("2d", { alpha: false });
    if (!context) return;

    const landscape = createLandscape(context);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame, lastFrame, distance = 0;
    let pan = 0, tilt = 0, targetPan = 0, targetTilt = 0;

    function follow(event) {
      if (event.pointerType !== "mouse" || reduced.matches) return;
      targetPan = event.clientX / window.innerWidth - 0.5;
      targetTilt = event.clientY / window.innerHeight - 0.5;
    }

    function animate(now) {
      frame = requestAnimationFrame(animate);
      const elapsed = now - lastFrame;
      if (elapsed < 1000 / 30 - 1) return;
      lastFrame = now;
      const seconds = Math.min(elapsed / 1000, 0.1);
      distance += seconds * 0.65;
      const ease = 1 - Math.exp(-seconds * 3);
      pan += (targetPan - pan) * ease;
      tilt += (targetTilt - tilt) * ease;
      landscape.draw(distance, pan, tilt);
    }

    function refresh() {
      cancelAnimationFrame(frame);
      if (document.hidden) return;
      if (reduced.matches) {
        pan = tilt = targetPan = targetTilt = 0;
      }
      landscape.resize(element.clientWidth, element.clientHeight, window.devicePixelRatio);
      landscape.draw(distance, pan, tilt);
      lastFrame = performance.now();
      if (!reduced.matches) frame = requestAnimationFrame(animate);
    }

    refresh();
    window.addEventListener("pointermove", follow);
    window.addEventListener("resize", refresh);
    document.addEventListener("visibilitychange", refresh);
    reduced.addEventListener("change", refresh);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("resize", refresh);
      document.removeEventListener("visibilitychange", refresh);
      reduced.removeEventListener("change", refresh);
    };
  }, []);

  return <canvas className="contours" aria-hidden="true" ref={canvas} />;
}

export default memo(Contours);
