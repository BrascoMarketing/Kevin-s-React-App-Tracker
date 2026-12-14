import { memo, useEffect, useRef } from "react";
import { createLandscape } from "../utils/landscape";

function Contours({ ambient }) {
  const canvas = useRef(null);

  useEffect(() => {
    const element = canvas.current;
    const dialog = ambient.current;
    const context = element.getContext("2d", { alpha: false });
    if (!context) return;

    const landscape = createLandscape(context);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame, lastFrame, elapsedSeconds = 0;
    let openness = 0;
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
      elapsedSeconds += seconds;
      const ease = 1 - Math.exp(-seconds * 3);
      openness += (Number(dialog.open) - openness) * (1 - Math.exp(-seconds * 1.45));
      pan += (targetPan - pan) * ease;
      tilt += (targetTilt - tilt) * ease;
      landscape.draw(elapsedSeconds * 0.65, pan, tilt, elapsedSeconds, openness);
    }

    function refresh() {
      cancelAnimationFrame(frame);
      if (document.hidden) return;
      if (reduced.matches) {
        pan = tilt = targetPan = targetTilt = 0;
        openness = Number(dialog.open);
      }
      landscape.resize(element.clientWidth, element.clientHeight, window.devicePixelRatio);
      landscape.draw(elapsedSeconds * 0.65, pan, tilt, elapsedSeconds, openness);
      lastFrame = performance.now();
      if (!reduced.matches) frame = requestAnimationFrame(animate);
    }

    refresh();
    const observer = new MutationObserver(() => {
      if (reduced.matches) refresh();
    });
    observer.observe(dialog, { attributes: true, attributeFilter: ["open"] });
    window.addEventListener("pointermove", follow);
    window.addEventListener("resize", refresh);
    document.addEventListener("visibilitychange", refresh);
    reduced.addEventListener("change", refresh);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("resize", refresh);
      document.removeEventListener("visibilitychange", refresh);
      reduced.removeEventListener("change", refresh);
    };
  }, [ambient]);

  return <canvas className="contours" aria-hidden="true" ref={canvas} />;
}

export default memo(Contours);
