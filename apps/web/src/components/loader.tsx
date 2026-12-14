import { N_DOT, N_NODES } from "./brand";

const [a, b, c, d] = N_NODES;
const N_PATH = `M${a.x} ${a.y}L${b.x} ${b.y}L${c.x} ${c.y}L${d.x} ${d.y}`;

/**
 * The loading state: the Neuronaut "N" as a tiny network. An orange signal runs
 * along it, each node lights as the signal reaches it, then the goal-dot pops.
 * CSS only, so it works before any script has loaded.
 */
export function Loader({ label = "Loading", full = false }: { label?: string; full?: boolean }) {
  return (
    <div className={full ? "loader loader-full" : "loader"} role="status" aria-live="polite">
      <svg className="loader-mark" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
        <path className="loader-track" d={N_PATH} />
        <path className="loader-trace" d={N_PATH} pathLength={100} />
        {N_NODES.map((n, i) => (
          <circle key={i} className="loader-node" style={{ "--i": i } as React.CSSProperties} cx={n.x} cy={n.y} r="5.5" />
        ))}
        <circle className="loader-goal" cx={N_DOT.x} cy={N_DOT.y} r="6.5" />
        <circle className="loader-signal" r="4" style={{ offsetPath: `path("${N_PATH}")` }} />
      </svg>
      <span className="loader-label">
        {label}
        <span className="loader-dots" aria-hidden="true">
          <span>.</span>
          <span>.</span>
          <span>.</span>
        </span>
      </span>
    </div>
  );
}
