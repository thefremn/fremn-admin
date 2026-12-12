export type Tone = "blue" | "amber" | "violet" | "teal" | "green" | "grey" | "red";

// One colour family per pipeline stage, shared by requests, demos, Solvia and blog.
//   blue   → fresh / needs a first look
//   amber  → waiting on someone
//   violet → actively being worked
//   teal   → done, follow-up pending
//   green  → successful outcome / live
//   grey   → closed or not live
//   red    → dead end
const STATUS_TONES: Record<string, Tone> = {
  new: "blue",
  contacted: "amber",
  in_progress: "violet",
  demo_scheduled: "violet",
  demo_done: "teal",
  resolved: "green",
  converted: "green",
  published: "green",
  closed: "grey",
  draft: "grey",
  spam: "red",
  lost: "red",
};

export function statusTone(status: string | null | undefined): Tone {
  return (status && STATUS_TONES[status]) || "grey";
}

export function toneClass(tone: Tone): string {
  return `tone-${tone}`;
}

export function humanizeStatus(status: string): string {
  const text = status.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}
