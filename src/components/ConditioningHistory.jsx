import { formatDuration } from "../utils/conditioning";

export default function ConditioningHistory({ logs }) {
  const circuits = logs.filter((log) => log.kind === "hiit");
  const burpees = logs.filter((log) => log.kind === "burpee");
  const complete = circuits.filter((log) => log.completed).length;
  const rounds = circuits.reduce((sum, log) => sum + log.rounds, 0);
  const seconds = logs.reduce((sum, log) => sum + log.seconds, 0);
  const reps = burpees.reduce((sum, log) => sum + log.reps, 0);
  const timedRecords = new Map();
  const targetRecords = new Map();
  burpees.forEach((log) => {
    if (log.mode === "timed" && log.seconds === log.goal) {
      timedRecords.set(log.goal, Math.max(timedRecords.get(log.goal) ?? 0, log.reps));
    }
    if (log.mode === "target" && log.reps >= log.goal) {
      targetRecords.set(log.goal, Math.min(targetRecords.get(log.goal) ?? Infinity, log.seconds));
    }
  });

  return (
    <section className="rounded-xl border border-white/20 bg-white/10 p-4 text-white shadow-lg lg:col-span-2">
      <h2 className="mb-3 text-xl font-bold">Conditioning</h2>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Completed HIIT sessions / circuits", complete],
          ["Completed rounds", rounds],
          ["Total conditioning time", formatDuration(seconds)],
          ["Burpee repetitions", reps],
        ].map(([label, value]) => (
          <div key={label}><dt className="text-sm text-gray-300">{label}</dt><dd className="text-xl font-semibold">{value}</dd></div>
        ))}
      </dl>

      <h3 className="mt-4 font-semibold">Burpee personal records</h3>
      {timedRecords.size + targetRecords.size === 0 ? <p className="text-sm text-gray-300">No records yet.</p> : (
        <ul className="space-y-1 text-sm text-gray-300">
          {[...timedRecords].sort(([a], [b]) => a - b).map(([goal, best]) =>
            <li key={`time-${goal}`}>{best} reps in {formatDuration(goal)}</li>)}
          {[...targetRecords].sort(([a], [b]) => a - b).map(([goal, best]) =>
            <li key={`target-${goal}`}>{goal} reps in {formatDuration(best)}</li>)}
        </ul>
      )}

      <details className="mt-4">
        <summary className="cursor-pointer font-semibold">Conditioning history ({logs.length})</summary>
        {!logs.length && <p className="mt-2 text-sm text-gray-300">No conditioning logged yet.</p>}
        <ol className="mt-2 max-h-80 space-y-2 overflow-auto">
          {[...logs].reverse().sort((a, b) => b.date - a.date).map((log) => (
            <li key={log.id} className="rounded bg-gray-900 p-2 text-sm">
              <p className="text-gray-300">{new Date(log.date).toLocaleDateString()}</p>
              {log.kind === "hiit" ? (
                <>
                  <p>HIIT · {log.completed ? "Completed" : "Partial"} · {log.rounds}/{log.plannedRounds} rounds · {formatDuration(log.seconds)}</p>
                  <p className="break-words text-gray-300">{log.exercises.join(" · ")} · {log.work}s work / {log.recovery}s recovery</p>
                </>
              ) : (
                <p>The Burpee Tax · {log.reps} reps · {formatDuration(log.seconds)} · {log.mode === "timed" ? `${formatDuration(log.goal)} goal` : `${log.goal} rep target`}</p>
              )}
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
