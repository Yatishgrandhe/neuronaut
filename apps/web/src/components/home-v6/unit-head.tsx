import Link from "next/link";
import { units } from "../home-sky/content";

/** Opens a unit's part of the home page: which unit the next sections belong to, and the way into it. */
export function UnitHead({ n }: { n: 1 | 2 | 3 }) {
  const u = units[n - 1];
  return (
    <div id={`home-unit-${n}`} className="uh">
      <div className="w6 uh-in">
        <p className="uh-n">Unit {n}</p>
        <div>
          <h2 className="uh-t">{u.title}</h2>
          <p className="uh-d">{u.description}</p>
        </div>
        <Link href={`/learn/${u.id}`} className="link uh-go">
          See its {u.lessons.length} lessons
        </Link>
      </div>
    </div>
  );
}
