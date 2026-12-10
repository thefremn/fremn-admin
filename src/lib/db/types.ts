export type LeadStatus =
  | "new"
  | "contacted"
  | "in_progress"
  | "resolved"
  | "closed"
  | "spam";

export type DemoStatus =
  | "new"
  | "contacted"
  | "demo_scheduled"
  | "demo_done"
  | "converted"
  | "lost";

export interface BlogPost {
  id: number;
  created_at: string;
  updated_at: string;
  slug: string;
  title: string;
  excerpt: string;
  body_html: string;
  tag: string | null;
  read_time_minutes: number | null;
  author_name: string;
  author_bio: string | null;
  published: boolean;
  published_at: string | null;
}

export interface CareerRole {
  id: number;
  created_at: string;
  updated_at: string;
  title: string;
  department: string;
  location: string;
  type: string;
  tags: string[];
  email_subject: string | null;
  active: boolean;
  display_order: number;
}

export interface Request {
  id: number;
  created_at: string;
  clinic_name: string;
  contact_name: string;
  phone: string;
  email: string;
  specialty: string | null;
  automation_note: string | null;
  status: LeadStatus;
}

export interface SolviaRequest {
  id: string;
  created_at: string;
  updated_at: string;
  name: string;
  email: string;
  phone: string;
  organization: string | null;
  message: string;
  source: string;
  status: LeadStatus;
}

export interface Testimonial {
  id: number;
  created_at: string;
  name: string;
  role: string;
  location: string;
  specialty: string;
  quote: string;
  initials: string;
  color: string;
  active: boolean;
}

export interface DemoLead {
  id: string;
  doctor_name: string;
  clinic_name: string;
  location_city: string;
  phone: string;
  consent: boolean;
  status: DemoStatus;
  created_at: string;
  updated_at: string;
}
