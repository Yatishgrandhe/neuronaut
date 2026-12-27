import Link from "next/link";
import { units } from "../home-sky/content";
import { InView } from "./in-view";

/** Opens a unit's part of the home page: which unit the next sections belong to, and the way into it. */
export function UnitHead({ n }: { n: 1 | 2 | 3 }) {
  const u = units[n - 1];
  return (
    <InView id={`home-unit-${n}`} className="uh">
      <div className="w6 uh-in">
        <p className="uh-n">
          Unit <span className="num">{n}</span>
        </p>
        <div>
          <h2 className="uh-t">
            <span className="uh-mark">
              {u.title}
              <svg viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <path d="M3 9.5C52 5.5 118 4 171 5.5s88 3 126-1.5" />
              </svg>
            </span>
          </h2>
          <p className="uh-d">{u.description}</p>
        </div>
        <Link href={`/learn/${u.id}`} className="link uh-go">
          See its {u.lessons.length} lessons
        </Link>
      </div>
    </InView>
  );
}
