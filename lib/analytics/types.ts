/**
 * Analytics types and constants shared by the tracker (browser), the ingest
 * API and the admin dashboard. Must stay free of server-only imports.
 */

export const EVENT_TYPES = ["pageview", "scroll", "section", "cta", "engage"] as const;
export type ClientEventType = (typeof EVENT_TYPES)[number];
/** Server-recorded conversions. */
export type ServerEventType = "lead" | "apply";
export type EventType = ClientEventType | ServerEventType;

export const CHANNELS = ["ai", "search", "social", "referral", "campaign", "direct"] as const;
export type Channel = (typeof CHANNELS)[number];

export const CHANNEL_LABELS: Record<Channel, string> = {
  ai: "AI assistant",
  search: "Search",
  social: "Social",
  referral: "Referral",
  campaign: "Campaign",
  direct: "Direct",
};

export const CTA_KINDS = [
  "book_call",
  "contact",
  "startup",
  "email",
  "phone",
  "whatsapp",
  "social",
  "hire",
] as const;
export type CtaKind = (typeof CTA_KINDS)[number];

export const CTA_KIND_LABELS: Record<CtaKind, string> = {
  book_call: "Book a call",
  contact: "Contact",
  startup: "Startup form",
  email: "Email",
  phone: "Phone",
  whatsapp: "WhatsApp",
  social: "Social profile",
  hire: "Hiring",
};

/** Home page sections in page order (used for the drop-off chart). */
export const HOME_SECTIONS = [
  "hero",
  "content",
  "drone",
  "craft",
  "cta",
  "techstack",
  "footer",
] as const;
export type HomeSection = (typeof HOME_SECTIONS)[number];

export const HOME_SECTION_LABELS: Record<HomeSection, string> = {
  hero: "Hero",
  content: "Services / content",
  drone: "Drone spotlight",
  craft: "Craft reveal",
  cta: "Call-to-action",
  techstack: "Tech stack",
  footer: "Footer (bottom)",
};

export const SCROLL_MILESTONES = [25, 50, 75, 100] as const;

export const DEVICES = ["mobile", "tablet", "desktop"] as const;
export type Device = (typeof DEVICES)[number];

export const LIMITS = {
  path: 200,
  label: 80,
  source: 40,
  host: 100,
  utm: 100,
  id: 40,
  batch: 20,
  maxEngagedMs: 6 * 60 * 60 * 1000,
} as const;

/** Where a session came from. Computed in the browser, re-validated on the server. */
export interface Attribution {
  sid: string;
  source: string;
  channel: Channel;
  landingPage: string;
  referrerHost?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

/** An event as sent by the tracker. */
export interface ClientEvent {
  type: ClientEventType;
  /** Session id (per browser tab). */
  sid: string;
  /** Page-view id, groups the events of one page view. */
  pv: string;
  path: string;
  source: string;
  channel: Channel;
  /* pageview */
  landing?: boolean;
  referrerHost?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  /* scroll / engage */
  depth?: number;
  ms?: number;
  /* section / cta */
  section?: string;
  kind?: CtaKind;
  label?: string;
}

export const RANGES = ["24h", "7d", "30d", "90d"] as const;
export type Range = (typeof RANGES)[number];

export const RANGE_LABELS: Record<Range, string> = {
  "24h": "24 hours",
  "7d": "7 days",
  "30d": "30 days",
  "90d": "90 days",
};

export interface Kpis {
  visitors: number;
  sessions: number;
  pageviews: number;
  ctaClicks: number;
  leads: number;
  applications: number;
  avgEngagedMs: number;
}

export interface SourceRow {
  source: string;
  channel: Channel;
  sessions: number;
  visitors: number;
  ctaClicks: number;
  leads: number;
}

export interface PageRow {
  path: string;
  views: number;
  avgEngagedMs: number;
  avgScroll: number;
  /** Share of views that reached the bottom (0–1). */
  reachedBottom: number;
}

export interface CtaRow {
  kind: CtaKind;
  label: string;
  section: string;
  path: string;
  clicks: number;
}

export interface AnalyticsSummary {
  range: Range;
  from: string;
  to: string;
  kpis: Kpis;
  previous: Kpis;
  daily: { date: string; count: number }[];
  sources: SourceRow[];
  pages: PageRow[];
  homeViews: number;
  sections: { section: HomeSection; views: number }[];
  funnel: { sessions: number; viewedContact: number; clickedCta: number; submittedLead: number };
  ctas: CtaRow[];
  ctaByKind: { kind: CtaKind; clicks: number }[];
  devices: { device: Device; sessions: number }[];
  countries: { country: string; sessions: number }[];
}

export function isChannel(value: unknown): value is Channel {
  return typeof value === "string" && (CHANNELS as readonly string[]).includes(value);
}

export function isCtaKind(value: unknown): value is CtaKind {
  return typeof value === "string" && (CTA_KINDS as readonly string[]).includes(value);
}

export function isRange(value: unknown): value is Range {
  return typeof value === "string" && (RANGES as readonly string[]).includes(value);
}
