import { useEffect, useRef, useState } from "react";
import { buildCircuit, formatDuration } from "../utils/conditioning";

const buttonClass = "rounded bg-gray-700 px-3 py-2 hover:bg-gray-600";
const primaryClass = "rounded bg-green-700 px-3 py-2 hover:bg-green-600 disabled:opacity-50";

function elapsedAt({ start, elapsed }, limit) {
  return Math.min(limit, elapsed + (start === null ? 0 : Math.max(0, Date.now() - start)));
}

function useWorkoutClock(limit = Infinity) {
  const clock = useRef({ start: null, elapsed: 0 });
  const [status, setStatus] = useState("ready");
  const [elapsed, setElapsed] = useState(0);

  function read() {
    return elapsedAt(clock.current, limit);
  }

  function resume() {
    clock.current.start = Date.now();
    setStatus("running");
  }

  function stop(nextStatus = "paused") {
    const current = read();
    clock.current = { start: null, elapsed: current };
    setElapsed(current);
    setStatus(nextStatus);
    return current;
  }

  useEffect(() => {
    if (status !== "running") return;
    const tick = () => {
      const current = elapsedAt(clock.current, limit);
      setElapsed(current);
      if (current >= limit) {
        clock.current = { start: null, elapsed: current };
        setStatus("ended");
      }
    };
    const timer = window.setInterval(tick, 100);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("pageshow", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("pageshow", tick);
    };
  }, [limit, status]);

  return { status, elapsed, read, resume, stop, sync: setElapsed };
}

function useTimerAudio(phase, remaining, running) {
  const context = useRef(null);
  const lastCue = useRef({ phase: null, remaining: null });

  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      context.current ??= new Audio();
      context.current.resume().catch(() => {});
    } catch {
      // Timer remains usable when audio is unavailable.
    }
  }

  useEffect(() => {
    const ctx = context.current;
    if (!running || ctx?.state !== "running") return;
    const transition = phase !== lastCue.current.phase;
    const countdown = remaining >= 1 && remaining <= 3 && remaining !== lastCue.current.remaining;
    lastCue.current = { phase, remaining };
    if (!transition && !countdown) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.frequency.value = transition ? 880 : 520;
    gain.gain.setValueAtTime(0.11, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.18);
  }, [phase, remaining, running]);

  useEffect(() => () => {
    context.current?.close().catch(() => {});
    context.current = null;
  }, []);

  return unlock;
}

function TimerControls({ clock, unlock, onSkip, onEnd }) {
  return (
    <div className="flex flex-wrap gap-2">
      {clock.status === "running" ? (
        <button className={buttonClass} onClick={() => clock.stop()}>Pause</button>
      ) : (
        <button className={primaryClass} onClick={() => { unlock(); clock.resume(); }}>
          {clock.status === "paused" ? "Resume" : "Start"}
        </button>
      )}
      {clock.status === "ready" ? (
        <button className={buttonClass} onClick={onSkip}>Skip phase</button>
      ) : (
        <>
          {onSkip && <button className={buttonClass} onClick={onSkip}>Skip interval</button>}
          <button className={buttonClass} onClick={onEnd}>End</button>
        </>
      )}
    </div>
  );
}

export function HiitTimer({ settings, onFinish }) {
  const [intervals] = useState(() => buildCircuit(settings));
  const [skip, setSkip] = useState({ offset: 0, work: [] });
  const [review, setReview] = useState(null);
  const total = intervals.at(-1).end;
  const clock = useWorkoutClock(total - skip.offset);
  const position = Math.min(total, clock.elapsed + skip.offset);
  const index = intervals.findIndex((interval) => interval.end > position);
  const interval = intervals[index];
  const remaining = interval ? Math.ceil((interval.end - position) / 1000) : 0;
  const upcoming = intervals.slice(index + 1).find((entry) => entry.work);
  const unlock = useTimerAudio(index, remaining,
    !review && (clock.status === "running" || (!interval && clock.status === "ended")));

  function resultAt(elapsed) {
    const reached = Math.min(total, elapsed + skip.offset);
    let rounds = 0;
    for (let round = 1; round <= settings.rounds; round++) {
      const work = intervals.filter((entry) => entry.work && entry.round === round);
      if (work.at(-1).end <= reached && !work.some((entry) => skip.work.includes(entry.end))) rounds++;
    }
    return {
      kind: "hiit", rounds, plannedRounds: settings.rounds,
      completed: rounds === settings.rounds,
      seconds: Math.floor((reached - skip.offset) / 1000),
      exercises: settings.exercises, work: settings.work, recovery: settings.recovery,
    };
  }

  function skipInterval() {
    if (clock.status === "ready") {
      onFinish(null);
      return;
    }
    const now = clock.read() + skip.offset;
    const current = intervals.find((entry) => entry.end > now);
    if (!current) return;
    clock.sync(now - skip.offset);
    setSkip({
      offset: skip.offset + current.end - now,
      work: current.work ? [...skip.work, current.end] : skip.work,
    });
  }

  const result = review || (!interval ? resultAt(clock.elapsed) : null);

  return (
    <div className="space-y-3">
      <h3 className="text-lg font-semibold">HIIT Circuit</h3>
      {result ? (
        <>
          <p role="status">{result.rounds} of {result.plannedRounds} rounds completed · {formatDuration(result.seconds)}</p>
          <button className={primaryClass} onClick={() => onFinish(result)}>Save and continue</button>
        </>
      ) : (
        <>
          <p className={interval.work ? "interval-work" : "interval-rest"}>Round {interval.round} of {settings.rounds} · {interval.work ? "Work" : "Recovery"}</p>
          <p className="break-words text-xl font-semibold">{interval.work ? interval.exercise : "Recover"}</p>
          <p className="text-5xl font-bold tabular-nums" role="timer" aria-label="Interval time remaining">{formatDuration(remaining)}</p>
          <p className="break-words text-sm text-gray-300">Up next: {upcoming?.exercise || "Circuit finish"}</p>
          <progress aria-label="Circuit progress" value={position} max={total} className="w-full accent-green-500" />
          <TimerControls clock={clock} unlock={unlock} onSkip={skipInterval}
            onEnd={() => setReview(resultAt(clock.stop("ended")))} />
        </>
      )}
    </div>
  );
}

export function BurpeeTimer({ settings, onFinish }) {
  const [reps, setReps] = useState("");
  const timed = settings.burpeeMode === "timed";
  const goal = timed ? settings.burpeeSeconds : settings.burpeeTarget;
  const clock = useWorkoutClock(timed ? goal * 1000 : Infinity);
  const elapsed = Math.floor(clock.elapsed / 1000);
  const remaining = Math.max(0, goal - elapsed);
  const finished = clock.status === "ended" || (timed && remaining === 0);
  const unlock = useTimerAudio(remaining === 0 ? "finished" : "burpees", remaining,
    timed && (clock.status === "running" || remaining === 0));
  const validReps = reps !== "" && Number.isInteger(Number(reps)) && Number(reps) >= 0 && Number(reps) <= 10000;

  function save(event) {
    event.preventDefault();
    if (!validReps || (timed && !finished)) return;
    const seconds = Math.floor(clock.stop("ended") / 1000);
    onFinish({ kind: "burpee", mode: settings.burpeeMode, goal, reps: Number(reps), seconds: timed ? Math.min(goal, seconds) : seconds });
  }

  return (
    <div className="space-y-3">
      <h3 className="text-lg font-semibold">The Burpee Tax</h3>
      <p className="text-gray-300">{timed ? `${goal} seconds` : `Target ${goal} repetitions`}</p>
      <p className="text-5xl font-bold tabular-nums" role="timer" aria-label={timed ? "Time remaining" : "Elapsed time"}>
        {formatDuration(timed ? remaining : elapsed)}
      </p>
      {!finished && <TimerControls clock={clock} unlock={unlock}
        onSkip={clock.status === "ready" ? () => onFinish(null) : undefined}
        onEnd={() => clock.stop("ended")} />}
      {clock.status !== "ready" && (
        <form onSubmit={save} className="space-y-3">
          <label className="block text-sm">
            Completed repetitions
            <input className="mt-1 block max-w-full rounded bg-gray-800 p-2" type="number"
              min="0" max="10000" required value={reps} onChange={(event) => setReps(event.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button className={primaryClass} disabled={!validReps || (timed && !finished)}>Save and continue</button>
            <button type="button" className={buttonClass} onClick={() => onFinish(null)}>Skip finisher</button>
          </div>
        </form>
      )}
    </div>
  );
}
