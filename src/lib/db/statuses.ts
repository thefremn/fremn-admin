export const REQUEST_STATUSES = [
  "new",
  "contacted",
  "in_progress",
  "resolved",
  "closed",
  "spam",
] as const;

export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const DEMO_STATUSES = [
  "new",
  "contacted",
  "demo_scheduled",
  "demo_done",
  "converted",
  "lost",
] as const;

export type DemoStatus = (typeof DEMO_STATUSES)[number];

// Display labels for request/solvia statuses.
export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  new: "New",
  contacted: "Contacted",
  in_progress: "In progress",
  resolved: "Resolved",
  closed: "Closed",
  spam: "Spam",
};

// Display labels for demo statuses.
export const DEMO_STATUS_LABELS: Record<DemoStatus, string> = {
  new: "New",
  contacted: "Contacted",
  demo_scheduled: "Demo scheduled",
  demo_done: "Demo done",
  converted: "Converted",
  lost: "Lost",
};

// Blog posts have no status column; they use the published boolean instead.
export const BLOG_PUBLISHED_LABELS: Record<string, string> = {
  true: "Published",
  false: "Draft",
};
