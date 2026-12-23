import { useEffect, useRef, useState } from "react";
import { ArrowsPointingInIcon, ArrowsPointingOutIcon, ClockIcon, MapPinIcon, XMarkIcon } from "@heroicons/react/24/outline";
import Contours from "./Contours";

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
  const [coordinates, setCoordinates] = useState(null);
  const [locating, setLocating] = useState(false);
  const locationRequest = useRef(0);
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

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(""), 4500);
    return () => clearTimeout(timer);
  }, [error]);

  function toggleLocation() {
    setError("");
    // A one-time browser lookup can finish after cancellation or a new session.
    const request = ++locationRequest.current;
    if (coordinates || locating) {
      setCoordinates(null);
      setLocating(false);
      return;
    }
    function finish(position) {
      if (request !== locationRequest.current || !dialog.current?.open) return;
      setLocating(false);
      reveal();
      if (!position) {
        setError("Location unavailable. Using your time zone.");
        return;
      }
      const { latitude, longitude } = position.coords;
      setCoordinates([latitude, longitude].map(value => Math.round(value * 10) / 10));
    }
    setLocating(true);
    try {
      navigator.geolocation.getCurrentPosition(finish, () => finish(), { timeout: 10000, maximumAge: 300000 });
    } catch {
      finish();
    }
  }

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
    locationRequest.current++;
    setLocating(false);
    setCoordinates(null);
    setError("");
    setClock(false);
    if (ownsFullscreen.current && document.fullscreenElement) {
      ownsFullscreen.current = false;
      document.exitFullscreen().catch(() => {});
    }
  }

  return (
    <>
      <Contours ambient={dialog} coordinates={coordinates} />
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
          <button aria-label="Use my location for sun and moon positions" aria-pressed={Boolean(coordinates)}
            aria-busy={locating} onClick={toggleLocation}
            title={locating ? "Cancel location lookup" : coordinates ? "Switch back to time zone" : "Use my location for this session’s sky"}>
            <MapPinIcon />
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
    </>
  );
}
