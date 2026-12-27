import { createFileRoute } from "@tanstack/react-router";
import { Check, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";

import workout from "@/assets/app-workout.webp";
import { Logo, Mark } from "@/components/built/logo";
import { Screens } from "@/components/built/screens";
import { SiteDialog, type Panel, type Topic } from "@/components/built/site-dialog";
import { WeekBoard } from "@/components/built/week-board";

const TITLE = "BUILT | A plan that moves when you do";
const DESCRIPTION =
  "BUILT writes your training week and your meals, then rewrites them when life changes. Training, nutrition and an AI coach in one app for $30 a month.";
const SHARE_IMAGE = "https://fitness-platform-blue.vercel.app/og.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:image", content: SHARE_IMAGE },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: SHARE_IMAGE },
    ],
  }),
  component: Index,
});

const NAV = [
  ["The app", "#app"],
  ["How it works", "#how"],
  ["Price", "#price"],
  ["Questions", "#questions"],
] as const;

// How long each part takes, drawn as one bar. `grow` is its share of the width.
const STAGES = [
  {
    time: "A few minutes",
    grow: 1,
    text: "Answer short questions: your goal, your days, your kit, your food, anything that hurts.",
  },
  {
    time: "A minute",
    grow: 0.6,
    text: "Your coach writes the first week, workouts and meals together.",
  },
  {
    time: "Every day",
    grow: 3,
    text: "Open Today and do what is green. Tick it off, swap it, or say what changed.",
  },
  {
    time: "Every month",
    grow: 1.4,
    text: "Check in with your weight and photos. The plan is reviewed and moves on.",
  },
] as const;

const MEALS = [
  ["Breakfast", "Half a zaatar manousheh with eggs and vegetables", 625],
  ["Lunch", "Lentil soup and a chicken taouk wrap", 695],
  ["Snack", "Two boiled eggs and a piece of fruit", 275],
  ["Dinner", "Stuffed zucchini with rice and lentils", 625],
] as const;

const INCLUDED = [
  "Training that progresses with you",
  "Meals, macros and water",
  "Your AI coach, any time",
  "Progress and monthly check-ins",
  "Every update and new feature",
];

const FAQ = [
  [
    "Is there a free trial?",
    "No. There is no free trial. BUILT is $30 a month, with everything included, and you can cancel anytime.",
  ],
  [
    "Can I cancel anytime?",
    "Yes. Cancel from inside the app in a couple of taps. You keep access until the end of the period you have already paid for.",
  ],
  [
    "Why only one plan?",
    "Because nutrition and training work together. There’s no need to guess which tier you need. One subscription gives you the complete experience.",
  ],
  [
    "Do you charge for updates?",
    "No. New features and updates are included in the same subscription.",
  ],
  [
    "What payment methods do you accept?",
    "Payment is handled through the App Store and Google Play, so any payment method already on your account works.",
  ],
] as const;

/** Parts below the fold rise in once as they arrive. Everything is visible
    without script, and with reduced motion nothing is ever hidden. */
function useArrivals() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const parts = [...document.querySelectorAll<HTMLElement>("[data-in], [data-shutter]")].filter(
      (el) => el.getBoundingClientRect().top > innerHeight,
    );
    const seen = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          target.classList.remove("waiting");
          seen.unobserve(target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    for (const el of parts) {
      el.classList.add("waiting");
      seen.observe(el);
    }
    return () => {
      seen.disconnect();
      for (const el of parts) el.classList.remove("waiting");
    };
  }, []);
}

function Index() {
  const [menu, setMenu] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(null);
  useArrivals();
  // The open phone menu covers the page: the page holds still, Escape closes it.
  useEffect(() => {
    if (!menu) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    const wide = matchMedia("(min-width: 68.01rem)");
    const grown = () => wide.matches && setMenu(false);
    document.documentElement.style.overflow = "hidden";
    addEventListener("keydown", close);
    wide.addEventListener("change", grown);
    return () => {
      document.documentElement.style.overflow = "";
      removeEventListener("keydown", close);
      wide.removeEventListener("change", grown);
    };
  }, [menu]);
  const open = (next: Panel) => {
    setMenu(false);
    setPanel(next);
  };
  const contact = (topic: Topic = "early-access") => open({ kind: "contact", topic });

  return (
    <div className="site">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="nav">
        <div className="wrap nav-row">
          <a href="#main" className="nav-logo" aria-label="BUILT home">
            <Logo />
          </a>
          <nav id="site-menu" className="nav-links" data-open={menu || undefined} aria-label="Main">
            {NAV.map(([label, href]) => (
              <a key={href} href={href} onClick={() => setMenu(false)}>
                {label}
              </a>
            ))}
            <button type="button" onClick={() => contact("question")}>
              Talk to us
            </button>
          </nav>
          <button type="button" className="btn btn-small" onClick={() => contact()}>
            Get early access
          </button>
          <button
            type="button"
            className="nav-toggle"
            aria-label={menu ? "Close menu" : "Open menu"}
            aria-expanded={menu}
            aria-controls="site-menu"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      <main id="main" inert={menu}>
        <section className="hero">
          <div className="wrap">
            <h1>
              A plan that moves <br />
              when you do
            </h1>
          </div>
          <div className="hero-body">
            <div className="hero-text">
              <p>
                BUILT writes your training week and your meals, then rewrites them when life
                changes. One app, $30 a month.
              </p>
              <button type="button" className="btn" onClick={() => contact()}>
                Get early access
              </button>
              <p className="hero-key">
                <span data-k="done">Black is done.</span>
                <span data-k="now">Green is now.</span>
                <span data-k="ahead">White is ahead.</span>
              </p>
            </div>
            <div className="hero-stage">
              <WeekBoard />
            </div>
          </div>
        </section>

        <section id="app" className="field white" aria-labelledby="screens-title">
          <div className="wrap">
            <Screens />
          </div>
        </section>

        <section id="how" className="field black">
          <div className="wrap">
            <h2 className="big">
              Answer once, <br />
              it keeps going
            </h2>
            <ol className="stages">
              {STAGES.map((s, i) => (
                <li
                  key={s.time}
                  style={{ "--grow": s.grow, "--i": i } as React.CSSProperties}
                  data-in
                >
                  <h3>{s.time}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="field green train">
          <div className="wrap train-grid">
            <div className="train-text">
              <h2 className="big">
                243 exercises, <br />
                each with a video
              </h2>
              <p className="lead">
                At the gym, at home with a pair of dumbbells, or with nothing at all. Your coach
                picks from the library and you can swap any exercise in two taps.
              </p>
              <p className="lead">
                Played tennis instead? Log it. Thirty minutes of sport counts as the day’s workout.
              </p>
            </div>
            <div className="train-shot">
              <img
                src={workout}
                alt="The workout screen: a bench press with two sets done, its video, and the exercises still to come"
                width={780}
                height={1688}
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
        </section>

        <section className="field stone">
          <div className="wrap food">
            <div className="food-text">
              <h2 className="big">
                Food you <br />
                already eat
              </h2>
              <p className="lead">
                A real day from the app, sized to your target. Not in the mood? Swap a meal for one
                with the same numbers, or photograph what is on your plate and it is counted.
              </p>
            </div>
            <table className="meals">
              <caption className="sr-only">One day of meals with calories</caption>
              <tbody>
                {MEALS.map(([slot, meal, kcal]) => (
                  <tr key={slot}>
                    <th scope="row">
                      <span>{slot}</span>
                      {meal}
                    </th>
                    <td>{kcal}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">The day, in calories</th>
                  <td>{MEALS.reduce((sum, m) => sum + m[2], 0).toLocaleString("en-US")}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <section className="field black">
          <div className="wrap coach">
            <h2 className="big">
              A coach that <br />
              remembers
            </h2>
            <div className="chat" data-ui="chat">
              <p className="from-you" data-in>
                My shoulder is sore again. Should I skip today?
              </p>
              <div className="from-coach" data-in>
                <Mark />
                <p>
                  Don’t skip, change it. You told me it hurts on overhead work, so I’d drop the
                  Arnold press and keep the rows. Want me to update today?
                </p>
              </div>
              <p className="from-you" data-in>
                Yes please
              </p>
              <div className="from-coach" data-in>
                <Mark />
                <p>
                  Done. Arnold press is out, chest-supported row is in. If it still hurts, stop and
                  tell me.
                </p>
              </div>
            </div>
            <p className="coach-note lead">
              Injuries, food you hate, the days you can’t train. Say it once. You can see everything
              it remembers, and delete any of it.
            </p>
          </div>
        </section>

        <section id="price" className="field white">
          <div className="wrap">
            <div className="ticket">
              <div className="ticket-main">
                <h2>Everything, one price</h2>
                <ul>
                  {INCLUDED.map((x) => (
                    <li key={x}>
                      <Check aria-hidden="true" strokeWidth={3} />
                      {x}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="ticket-stub">
                <p className="ticket-price">
                  $30<span>a month</span>
                </p>
                <button type="button" className="btn" onClick={() => contact()}>
                  Get early access
                </button>
              </div>
            </div>
            <p className="ticket-note">
              No free trial. Cancel anytime. The app is coming soon to the App Store and Google
              Play.
            </p>
          </div>
        </section>

        <section id="questions" className="questions">
          <div className="field-head black">
            <div className="wrap">
              <h2 className="big">Fair questions</h2>
            </div>
          </div>
          <dl>
            {FAQ.map(([q, a]) => (
              <div key={q} className="question">
                <div className="wrap question-row">
                  <dt>{q}</dt>
                  <dd>{a}</dd>
                </div>
              </div>
            ))}
          </dl>
        </section>

        <section id="contact" className="close green">
          <div className="wrap">
            <h2>
              Build <br />
              your best
            </h2>
            <div className="close-row">
              <p className="lead">Tell us you’re in and we’ll write back about joining.</p>
              <button type="button" className="btn" onClick={() => contact()}>
                Get early access
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="foot black" inert={menu}>
        <div className="wrap foot-row">
          <Logo className="foot-logo" />
          <nav aria-label="Footer">
            <button type="button" onClick={() => open({ kind: "about" })}>
              About
            </button>
            <button type="button" onClick={() => contact("partnership")}>
              Partnerships
            </button>
            <button type="button" onClick={() => contact("question")}>
              Contact
            </button>
            <button type="button" onClick={() => open({ kind: "legal" })}>
              Privacy and terms
            </button>
          </nav>
          <p>© {new Date().getFullYear()} BUILT</p>
        </div>
      </footer>
      <SiteDialog panel={panel} onClose={() => setPanel(null)} onContact={() => contact()} />
    </div>
  );
}
