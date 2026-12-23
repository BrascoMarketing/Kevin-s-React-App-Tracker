import { memo, useEffect, useRef } from "react";
import { daylight } from "../utils/daylight";
import { createLandscape } from "../utils/landscape";

function Contours({ ambient, coordinates }) {
  const canvas = useRef(null);
  const updatePoint = useRef(null);

  useEffect(() => {
    const element = canvas.current;
    const dialog = ambient.current;
    const context = element.getContext("2d", { alpha: false });
    if (!context) return;

    const landscape = createLandscape(context);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame, minuteTimer, lastFrame, elapsedSeconds = 0;
    let point, light, sampledAt;
    let openness = 0;
    let pan = 0, tilt = 0, targetPan = 0, targetTilt = 0;

    function follow(event) {
      if (event.pointerType !== "mouse" || reduced.matches) return;
      targetPan = event.clientX / window.innerWidth - 0.5;
      targetTilt = event.clientY / window.innerHeight - 0.5;
    }

    function draw() {
      if (dialog.open) {
        // Use wall time even after a suspended tab or a system-clock change.
        const now = Date.now();
        const second = Math.floor(now / 1000);
        if (second !== sampledAt) {
          light = daylight(new Date(now), point);
          sampledAt = second;
        }
      } else if (!openness) {
        light = sampledAt = undefined;
      }
      landscape.draw(elapsedSeconds * 0.65, pan, tilt, elapsedSeconds, openness, light);
    }

    function drawStill() {
      clearTimeout(minuteTimer);
      if (document.hidden || !reduced.matches) return;
      openness = Number(dialog.open);
      draw();
      if (dialog.open) minuteTimer = setTimeout(drawStill, 60000 - Date.now() % 60000);
    }

    updatePoint.current = coordinates => {
      point = coordinates ?? undefined;
      sampledAt = undefined;
      if (dialog.open) drawStill();
    };

    function animate(now) {
      frame = requestAnimationFrame(animate);
      const elapsed = now - lastFrame;
      if (elapsed < 1000 / 30 - 1) return;
      lastFrame = now;
      const seconds = Math.min(elapsed / 1000, 0.1);
      elapsedSeconds += seconds;
      const ease = 1 - Math.exp(-seconds * 3);
      const target = Number(dialog.open);
      // Let the vista open gently, but dim it before the dashboard finishes fading in.
      openness += (target - openness) * (1 - Math.exp(-seconds * (target ? 1.45 : 4.5)));
      if (Math.abs(target - openness) < 0.001) openness = target;
      pan += (targetPan - pan) * ease;
      tilt += (targetTilt - tilt) * ease;
      draw();
    }

    function refresh() {
      cancelAnimationFrame(frame);
      clearTimeout(minuteTimer);
      if (document.hidden) return;
      landscape.resize(element.clientWidth, element.clientHeight, window.devicePixelRatio);
      if (reduced.matches) {
        pan = tilt = targetPan = targetTilt = 0;
        drawStill();
        return;
      }
      draw();
      lastFrame = performance.now();
      frame = requestAnimationFrame(animate);
    }

    refresh();
    const observer = new MutationObserver(drawStill);
    observer.observe(dialog, { attributes: true, attributeFilter: ["open"] });
    window.addEventListener("pointermove", follow);
    window.addEventListener("resize", refresh);
    document.addEventListener("visibilitychange", refresh);
    reduced.addEventListener("change", refresh);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(minuteTimer);
      updatePoint.current = null;
      observer.disconnect();
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("resize", refresh);
      document.removeEventListener("visibilitychange", refresh);
      reduced.removeEventListener("change", refresh);
    };
  }, [ambient]);

  useEffect(() => {
    updatePoint.current?.(coordinates);
  }, [coordinates]);

  return <canvas className="contours" aria-hidden="true" ref={canvas} />;
}

export default memo(Contours);
