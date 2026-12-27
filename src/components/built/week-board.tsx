import { Check } from "lucide-react";
import { useState } from "react";

/* The week your coach writes. Black is done, green is today, white is ahead.
   Saying what changed rewrites the days that are left, the way the app's
   "Change my plan" does. */

type Day = { name: string; minutes: number };
type Change = {
  id: string;
  label: string;
  coach: string;
  days: [Day, Day, Day, Day];
  today: string[];
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const LONG = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;
const REST: Day = { name: "Rest", minutes: 0 };
const DONE: Day[] = [
  { name: "Upper body", minutes: 45 },
  { name: "Lower body", minutes: 50 },
  REST,
];

const START: Change = {
  id: "start",
  label: "",
  coach: "Three sessions left this week. Today is upper body.",
  days: [
    { name: "Upper body", minutes: 45 },
    { name: "Lower body", minutes: 50 },
    { name: "Full body", minutes: 40 },
    REST,
  ],
  today: [
    "Bench press, 4 × 10",
    "Lat pulldown, 4 × 12",
    "Arnold press, 3 × 12",
    "Face pull, 3 × 15",
  ],
};

const CHANGES: Change[] = [
  {
    id: "knee",
    label: "My knee hurts",
    coach: "Squats, lunges and jumps are out. Friday now trains hips and hamstrings.",
    days: [
      { name: "Upper body", minutes: 45 },
      { name: "Hips and back", minutes: 40 },
      { name: "Upper and core", minutes: 35 },
      REST,
    ],
    today: [
      "Bench press, 4 × 10",
      "Lat pulldown, 4 × 12",
      "Arnold press, 3 × 12",
      "Face pull, 3 × 15",
    ],
  },
  {
    id: "days",
    label: "Only 3 days this week",
    coach: "Two are done, so today covers everything that was left. Then you rest.",
    days: [{ name: "Full body", minutes: 55 }, REST, REST, REST],
    today: [
      "Romanian deadlift, 4 × 8",
      "Bench press, 4 × 10",
      "Lat pulldown, 4 × 12",
      "Walking lunge, 3 × 12",
    ],
  },
  {
    id: "short",
    label: "Shorter sessions",
    coach: "The big lifts stay, the extras go. Every session now fits in 25 minutes.",
    days: [
      { name: "Upper body", minutes: 25 },
      { name: "Lower body", minutes: 25 },
      { name: "Full body", minutes: 20 },
      REST,
    ],
    today: ["Bench press, 3 × 10", "Lat pulldown, 3 × 12", "Arnold press, 2 × 12"],
  },
  {
    id: "kit",
    label: "No equipment this week",
    coach: "Same muscles, your own bodyweight. The gym plan comes back next week.",
    days: [
      { name: "Push and pull", minutes: 35 },
      { name: "Legs at home", minutes: 35 },
      { name: "Full body", minutes: 30 },
      REST,
    ],
    today: ["Push-up, 4 × 12", "Superman hold, 4 × 30s", "Pike push-up, 3 × 8", "Plank, 3 × 45s"],
  },
];

export function WeekBoard() {
  const [id, setId] = useState("start");
  const now = CHANGES.find((c) => c.id === id) ?? START;
  const days = [...DONE, ...now.days];
  return (
    <div className="board" data-ui="week">
      <ol className="week" aria-label="This week">
        {days.map((d, i) => {
          const state = i < 3 ? "done" : i === 3 ? "now" : d.minutes ? "ahead" : "rest";
          const was = i < 3 ? d : START.days[i - 3]!;
          const changed = was.name !== d.name || was.minutes !== d.minutes;
          return (
            <li key={DAYS[i]} className="day" data-state={state}>
              <span className="day-name" aria-hidden="true">
                {DAYS[i]}
                {state === "done" && <Check strokeWidth={3} />}
              </span>
              <span className="sr-only">
                {LONG[i]}, {state === "done" ? "done" : state === "now" ? "today" : "ahead"}:{" "}
              </span>
              {/* A new key replays the entrance only for the days that changed. */}
              <span
                className="day-what"
                key={`${d.name}${d.minutes}`}
                data-changed={changed || undefined}
              >
                <b>{d.name}</b>
                {d.minutes > 0 && <span>{d.minutes} min</span>}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="board-foot">
        <div className="board-ask" role="group" aria-label="Tell the coach what changed">
          <p>Something changed?</p>
          <div>
            {CHANGES.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={id === c.id}
                onClick={() => setId(id === c.id ? "start" : c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div className="board-today" aria-live="polite">
          <p>{now.coach}</p>
          <ul aria-label="Today's exercises">
            {now.today.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
