import { units } from "../home-sky/content";
import { Stage, type Portal } from "./stage";

const STAGES = {
  1: { from: "neurons", to: "chip", lines: ["How AI", "Works"] },
  2: { from: "notebook", to: "desk", lines: ["Using", "AI Well"] },
  3: { from: "classroom", to: "library", lines: ["AI Ethics", "& Integrity"] },
} as const;

// The blank surfaces the next section grows out of: the laptop's screen, and the open book's pages.
const PORTALS: Partial<Record<1 | 2 | 3, Portal>> = {
  2: { still: "desk", colour: "#cbd6d5", quad: [[589, 421], [951, 394], [992, 632], [631, 682]] },
  3: { colour: "#d6b896", quad: [[685, 943], [1000, 932], [1033, 990], [682, 1002]], at: { x: 38, y: 66, scale: 1.1 } },
};

/** Opens a unit's part of the home page: its picture, its name, its lessons and the way into it. */
export function UnitHead({ n }: { n: 1 | 2 | 3 }) {
  const u = units[n - 1];
  const s = STAGES[n];
  return <Stage n={n} id={`home-unit-${n}`} lines={s.lines} from={s.from} to={s.to} portal={PORTALS[n]} about={u.description} href={`/learn/${u.id}`} lessons={u.lessons} />;
}
