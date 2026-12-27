import { useRef, useState } from "react";

import coach from "@/assets/app-coach.webp";
import food from "@/assets/app-food.webp";
import plan from "@/assets/app-plan.webp";
import today from "@/assets/app-today.webp";

const SCREENS = [
  {
    name: "Today",
    src: today,
    fact: "Your session, what is left to eat and your water. One button to start.",
    alt: "The Today screen: today’s session on green, the week as seven blocks, and the calories left",
  },
  {
    name: "Plan",
    src: plan,
    fact: "The whole week, day by day. Move a day, swap an exercise, switch to home.",
    alt: "The Plan screen: seven day bands, with today's exercises open",
  },
  {
    name: "Food",
    src: food,
    fact: "Meals that add up to your target. Swap one, or log what you really ate.",
    alt: "The Food screen: calories left as a large number, and the day's meals",
  },
  {
    name: "Coach",
    src: coach,
    fact: "Ask anything. It knows your plan, your injuries and what you ate.",
    alt: "The Coach screen: the coach swaps squats after a sore knee and offers to update the plan",
  },
] as const;

/** Real screens of the app, one at a time. */
export function Screens() {
  const [at, setAt] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (e: React.KeyboardEvent) => {
    const step =
      e.key === "ArrowDown" || e.key === "ArrowRight"
        ? 1
        : e.key === "ArrowUp" || e.key === "ArrowLeft"
          ? -1
          : 0;
    if (!step) return;
    e.preventDefault();
    const next = (at + step + SCREENS.length) % SCREENS.length;
    setAt(next);
    tabs.current[next]?.focus();
  };
  return (
    <div className="screens">
      <div className="screens-text">
        <h2 id="screens-title">Open it and start</h2>
        <div className="screens-names" role="tablist" aria-label="App screens" onKeyDown={move}>
          {SCREENS.map((s, i) => (
            <button
              key={s.name}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`screen-tab-${i}`}
              aria-selected={i === at}
              aria-controls="screen-panel"
              tabIndex={i === at ? 0 : -1}
              onClick={() => setAt(i)}
            >
              {s.name}
            </button>
          ))}
        </div>
        <p className="screens-fact" aria-live="polite">
          {SCREENS[at]!.fact}
        </p>
      </div>
      <div
        className="screens-stage"
        id="screen-panel"
        role="tabpanel"
        aria-labelledby={`screen-tab-${at}`}
        data-shutter
        data-screen={SCREENS[at]!.name}
      >
        {SCREENS.map((s, i) => (
          <img
            key={s.name}
            src={s.src}
            alt={i === at ? s.alt : ""}
            aria-hidden={i !== at}
            data-on={i === at || undefined}
            width={780}
            height={1688}
            loading={i ? "lazy" : "eager"}
            decoding="async"
          />
        ))}
      </div>
    </div>
  );
}
