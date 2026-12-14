import { useEffect, useRef, useState } from "react";
import { ArrowsPointingInIcon, ArrowsPointingOutIcon, ClockIcon, XMarkIcon } from "@heroicons/react/24/outline";

function LocalClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return <time>{now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>;
}

export default function AmbientMode({ dialog }) {
  const [clock, setClock] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [error, setError] = useState("");
  const ownsFullscreen = useRef(false);
  const timeout = useRef();

  function reveal() {
    const element = dialog.current;
    clearTimeout(timeout.current);
    element.classList.remove("idle");
    timeout.current = setTimeout(() => element.classList.add("idle"), 3500);
  }

  useEffect(() => {
    function changed() {
      const active = Boolean(document.fullscreenElement);
      setFullscreen(active);
      // Browser Escape may consume the key before the dialog receives it.
      if (!active && ownsFullscreen.current) {
        ownsFullscreen.current = false;
        dialog.current.close();
      }
    }
    document.addEventListener("fullscreenchange", changed);
    return () => {
      document.removeEventListener("fullscreenchange", changed);
      clearTimeout(timeout.current);
    };
  }, [dialog]);

  async function toggleFullscreen() {
    setError("");
    try {
      if (document.fullscreenElement) {
        ownsFullscreen.current = false;
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
        ownsFullscreen.current = true;
        if (!dialog.current?.open) await document.exitFullscreen();
      }
    } catch {
      setError("Fullscreen is unavailable. You can still use Ambient Mode here.");
    }
  }

  function reset() {
    clearTimeout(timeout.current);
    dialog.current.classList.remove("idle");
    setError("");
    setClock(false);
    if (ownsFullscreen.current && document.fullscreenElement) {
      ownsFullscreen.current = false;
      document.exitFullscreen().catch(() => {});
    }
  }

  return (
    <dialog ref={dialog} className="ambient" aria-label="Ambient Mode" onClose={reset}
      onPointerMove={reveal} onFocus={reveal} onKeyDown={reveal}
      onClick={event => {
        if (event.target === event.currentTarget) dialog.current.close();
      }}>
      {clock && <LocalClock />}
      <div className="ambient-tools">
        <button aria-label="Return to workout" title="Return to workout (Esc)" onClick={() => dialog.current.close()}>
          <XMarkIcon />
        </button>
        <button aria-label="Clock" title="Toggle clock" aria-pressed={clock} onClick={() => setClock(!clock)}>
          <ClockIcon />
        </button>
        {globalThis.document?.fullscreenEnabled && (
          <button aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            title={fullscreen ? "Exit fullscreen" : "Enter fullscreen"} onClick={toggleFullscreen}>
            {fullscreen ? <ArrowsPointingInIcon /> : <ArrowsPointingOutIcon />}
          </button>
        )}
      </div>
      {error && <p role="status">{error}</p>}
    </dialog>
  );
}
