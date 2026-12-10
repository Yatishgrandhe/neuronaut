"use client";

import Link from "next/link";
import { TileIcon } from "../onboarding/icons";
import { GOAL_OPTIONS } from "../onboarding/plan";
import { useStartTarget } from "../onboarding/start-cta";
import { markHeroEntry, useOnboarding, type GoalId } from "../onboarding/store";

/**
 * The first setup question, asked right in the hero. Each tile is a link to /start: choosing one
 * saves the goal in the setup store and /start opens on the step after it, so it is never asked
 * twice. Without JavaScript the tiles are plain links to setup. A goal chosen earlier shows as
 * selected after load (colour and a "selected" label only: nothing moves).
 */
export function HeroGoal() {
  const ob = useOnboarding();
  const { needsSetup } = useStartTarget();
  const saved = ob.ready ? ob.state.goal : null;

  const choose = (goal: GoalId) => {
    ob.update({ goal });
    // Someone who has finished setup (or has lesson progress) gets "You're all set" on /start, with the new goal.
    if (needsSetup) markHeroEntry();
  };

  return (
    <div className="h5-goal" role="group" aria-labelledby="h5-goal-h">
      <h2 id="h5-goal-h" className="h5-goal-h">
        What brings you here?
      </h2>
      <ul className="h5-goal-opts">
        {GOAL_OPTIONS.map((o) => (
          <li key={o.id}>
            <Link href="/start" className="h5-goal-opt" data-on={saved === o.id || undefined} onClick={() => choose(o.id)}>
              <TileIcon name={o.id} size={28} />
              <span>{o.label}</span>
              {saved === o.id ? <span className="visually-hidden"> (your current goal)</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
