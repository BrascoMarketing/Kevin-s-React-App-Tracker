import { memo, useEffect, useRef } from "react";

function Contours() {
  const layer = useRef(null);
  useEffect(() => {
    const element = layer.current;
    const enabled = window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)");
    function follow({ clientX, clientY }) {
      const x = (clientX / window.innerWidth - 0.5) * 24;
      const y = (clientY / window.innerHeight - 0.5) * 18;
      element.style.transform = `translate(${x}px, ${y}px)`;
    }
    function update() {
      window.removeEventListener("pointermove", follow);
      if (enabled.matches) window.addEventListener("pointermove", follow);
      else element.style.transform = "";
    }
    update();
    enabled.addEventListener("change", update);
    return () => {
      enabled.removeEventListener("change", update);
      window.removeEventListener("pointermove", follow);
    };
  }, []);

  return (
    <div className="contours" aria-hidden="true" ref={layer}>
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor">
        {[[-70, 270], [1370, 600], [890, -120]].map(([x, y], index) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(${index * 95})`}>
            {Array.from({ length: 31 }, (_, i) => (
              <path key={i} vectorEffect="non-scaling-stroke" opacity={i % 5 ? 0.45 : 1}
                transform={`rotate(${i * 1.5}) scale(${0.3 + i * 0.16})`}
                d="M-108 10C-136-48-68-68-28-80S55-110 71-67S137 4 92 43S24 45 5 80S-65 112-72 71S-93 43-108 10Z" />
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
}

export default memo(Contours);
