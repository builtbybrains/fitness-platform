import { useState, type FormEvent } from "react";

import legal from "@/components/built/legal.json";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type Topic = "early-access" | "question" | "partnership" | "support" | "privacy";
export type Panel = { kind: "contact"; topic: Topic } | { kind: "about" } | { kind: "legal" };

const TOPICS: [Topic, string][] = [
  ["early-access", "Early access"],
  ["question", "Question"],
  ["partnership", "Partnership"],
  ["support", "Support"],
  ["privacy", "Privacy or data"],
];
// The publishable key: it can only add a message, never read one.
const KEY = "sb_publishable_o8BQw4pGjP0g-OEOfNaZ0g_DhHSWH_5";
const URL = "https://kpsoovvsdunbohezbwnc.supabase.co/rest/v1/contact_messages";

const TITLE = {
  contact: "Talk to us",
  about: "What BUILT is",
  legal: "Privacy and terms",
} as const;
const INTRO = {
  contact: "We reply by email.",
  about: "Train. Fuel. Become.",
  legal: "The BUILT privacy and subscription policies.",
} as const;

export function SiteDialog({
  panel,
  onClose,
  onContact,
}: {
  panel: Panel | null;
  onClose: () => void;
  onContact: () => void;
}) {
  return (
    <Dialog open={panel !== null} onOpenChange={(open) => !open && onClose()}>
      {panel && (
        <DialogContent className="sheet">
          <DialogHeader className="sheet-head">
            <DialogTitle>
              {panel.kind === "contact" && panel.topic === "early-access"
                ? "Get early access"
                : TITLE[panel.kind]}
            </DialogTitle>
            <DialogDescription>{INTRO[panel.kind]}</DialogDescription>
          </DialogHeader>
          {panel.kind === "contact" && <ContactForm key={panel.topic} initial={panel.topic} />}
          {panel.kind === "about" && (
            <div className="sheet-text">
              <p>
                BUILT is an all-in-one fitness and nutrition platform powered by AI coaching. Built
                to help you train, fuel, and become a stronger, healthier, better you.
              </p>
              <p>
                From losing fat and building muscle to staying fit and improving sports performance,
                your plan is shaped around your goals. Training and nutrition work together. Your
                coach helps you stay consistent.
              </p>
              <button type="button" className="btn" onClick={onContact}>
                Get early access
              </button>
            </div>
          )}
          {panel.kind === "legal" && (
            <div className="sheet-text">
              {legal.map((x) => (
                <details key={x.title}>
                  <summary>{x.title}</summary>
                  {x.paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </details>
              ))}
            </div>
          )}
        </DialogContent>
      )}
    </Dialog>
  );
}

function ContactForm({ initial }: { initial: Topic }) {
  const [topic, setTopic] = useState<Topic>(initial);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error" | "bad-email">("idle");
  const [missing, setMissing] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = new FormData(form);
    // A filled hidden field means a bot: show it the sent state and send nothing.
    if (values.get("company")) {
      setState("sent");
      return;
    }
    // The database refuses a name or message that is only spaces; say so here instead.
    const name = String(values.get("name") ?? "").trim();
    const message = String(values.get("message") ?? "").trim();
    if (!name || !message) {
      setMissing(
        !name && !message
          ? "Add your name and a message."
          : !name
            ? "Add your name."
            : "Write a message.",
      );
      (form.elements.namedItem(!name ? "name" : "message") as HTMLElement | null)?.focus();
      return;
    }
    setMissing("");
    setState("sending");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(URL, {
        method: "POST",
        headers: { apikey: KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({
          name,
          email: String(values.get("email")).trim(),
          topic,
          message,
          source: "website",
        }),
        signal: controller.signal,
      });
      if (res.status === 400) {
        setState("bad-email");
        return;
      }
      if (!res.ok) throw new Error("Message not sent");
      setState("sent");
    } catch {
      setState("error");
    } finally {
      clearTimeout(timeout);
    }
  }

  if (state === "sent") {
    return (
      <p className="sheet-sent" role="status">
        Thanks. Your message has been sent. We’ll reply by email.
      </p>
    );
  }
  const problem =
    missing ||
    (state === "bad-email"
      ? "Check your email address and try again."
      : state === "error"
        ? "We couldn’t send that. Please try again in a moment."
        : "");
  return (
    <form
      onSubmit={submit}
      onInput={() => {
        if (missing) setMissing("");
        if (state === "bad-email") setState("idle");
      }}
      className="form"
    >
      <label>
        Your name
        <input required name="name" autoComplete="name" maxLength={120} />
      </label>
      <label>
        Email address
        <input
          required
          name="email"
          type="email"
          inputMode="email"
          aria-invalid={state === "bad-email" || undefined}
          pattern="[^\s@]+@[^\s@]+\.[^\s@]+"
          title="An email address like you@example.com"
          autoComplete="email"
          maxLength={254}
        />
      </label>
      <label>
        What’s on your mind?
        <select
          value={topic}
          onChange={(e) => setTopic(e.target.value as Topic)}
          aria-label="Topic"
        >
          {TOPICS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Message
        <textarea
          required
          name="message"
          rows={4}
          maxLength={4000}
          defaultValue={topic === "early-access" ? "I’d love to get early access to BUILT." : ""}
        />
      </label>
      <input
        name="company"
        className="hidden"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />
      {problem && (
        <p role="alert" className="form-problem">
          {problem}
        </p>
      )}
      <button type="submit" disabled={state === "sending"} className="btn">
        {state === "sending" ? "Sending…" : "Send message"}
      </button>
      <p className="form-note">We only use your details to reply to this message.</p>
    </form>
  );
}
