/**
 * Pure classification helpers (no DOM, no Node APIs) — used by the browser
 * tracker and the server, and unit-tested.
 */
import type { Channel, CtaKind, Device } from "./types";

interface SourceRule {
  name: string;
  channel: Channel;
  /** Matches the referrer host (without "www.") or a utm_source value. */
  match: RegExp;
}

// Order matters: first match wins.
const RULES: SourceRule[] = [
  // AI assistants
  {
    name: "ChatGPT",
    channel: "ai",
    match: /(^|\.)(chatgpt\.com|chat\.openai\.com|openai\.com)$|^chatgpt/,
  },
  { name: "Perplexity", channel: "ai", match: /(^|\.)perplexity\.ai$|^perplexity/ },
  {
    name: "Gemini",
    channel: "ai",
    match: /(^|\.)gemini\.google\.com$|(^|\.)bard\.google\.com$|^gemini/,
  },
  { name: "Claude", channel: "ai", match: /(^|\.)claude\.ai$|^claude/ },
  { name: "Copilot", channel: "ai", match: /(^|\.)copilot\.microsoft\.com$|^copilot/ },
  {
    name: "DeepSeek",
    channel: "ai",
    match: /(^|\.)chat\.deepseek\.com$|(^|\.)deepseek\.com$|^deepseek/,
  },
  { name: "Grok", channel: "ai", match: /(^|\.)grok\.com$|^grok/ },
  { name: "Meta AI", channel: "ai", match: /(^|\.)meta\.ai$/ },
  // Search engines
  { name: "Google", channel: "search", match: /(^|\.)google\.[a-z.]+$|^google$/ },
  { name: "Bing", channel: "search", match: /(^|\.)bing\.com$|^bing$/ },
  { name: "DuckDuckGo", channel: "search", match: /(^|\.)duckduckgo\.com$|^duckduckgo$/ },
  {
    name: "Yahoo",
    channel: "search",
    match: /(^|\.)search\.yahoo\.com$|(^|\.)yahoo\.com$|^yahoo$/,
  },
  { name: "Yandex", channel: "search", match: /(^|\.)yandex\.[a-z.]+$|^yandex$/ },
  { name: "Brave Search", channel: "search", match: /(^|\.)search\.brave\.com$/ },
  { name: "Ecosia", channel: "search", match: /(^|\.)ecosia\.org$/ },
  // Social
  { name: "LinkedIn", channel: "social", match: /(^|\.)linkedin\.com$|(^|\.)lnkd\.in$|^linkedin/ },
  {
    name: "X / Twitter",
    channel: "social",
    match: /(^|\.)(x\.com|twitter\.com|t\.co)$|^(twitter|x)$/,
  },
  { name: "Instagram", channel: "social", match: /(^|\.)instagram\.com$|^(instagram|ig)$/ },
  {
    name: "Facebook",
    channel: "social",
    match: /(^|\.)(facebook\.com|fb\.com|fb\.me)$|^(facebook|fb)$/,
  },
  { name: "YouTube", channel: "social", match: /(^|\.)(youtube\.com|youtu\.be)$|^youtube$/ },
  { name: "Reddit", channel: "social", match: /(^|\.)reddit\.com$|^reddit$/ },
  { name: "WhatsApp", channel: "social", match: /(^|\.)(whatsapp\.com|wa\.me)$|^whatsapp$/ },
  { name: "Threads", channel: "social", match: /(^|\.)threads\.(net|com)$|^threads$/ },
  { name: "GitHub", channel: "social", match: /(^|\.)github\.com$|^github$/ },
  { name: "Product Hunt", channel: "social", match: /(^|\.)producthunt\.com$/ },
];

/** Lower-cased host without "www.", or "" when the URL is empty/invalid. */
export function hostOf(url: string | null | undefined): string {
  if (!url) return "";
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

function prettyHost(host: string): string {
  return host.length > 40 ? host.slice(0, 40) : host;
}

export interface SourceInput {
  referrer?: string | null;
  utmSource?: string | null;
  /** This site's host, so internal navigation isn't counted as a referral. */
  siteHost: string;
}

export interface SourceResult {
  source: string;
  channel: Channel;
  /** True when the referrer is this site (caller should keep the previous source). */
  internal: boolean;
}

/**
 * Works out where a visit came from. utm_source wins over the referrer
 * (ChatGPT links carry `utm_source=chatgpt.com`); otherwise the referrer host
 * is matched against known AI assistants, search engines and social sites.
 */
export function classifySource({ referrer, utmSource, siteHost }: SourceInput): SourceResult {
  const utm = (utmSource ?? "")
    .trim()
    .toLowerCase()
    .replace(/^www\./, "");
  if (utm) {
    const rule = RULES.find((r) => r.match.test(utm));
    if (rule) return { source: rule.name, channel: rule.channel, internal: false };
    // Unknown utm_source: a tagged link we shared (newsletter, ad, partner…).
    return { source: prettyHost(utm), channel: "campaign", internal: false };
  }

  const host = hostOf(referrer);
  if (!host) return { source: "Direct", channel: "direct", internal: false };

  const site = siteHost.toLowerCase().replace(/^www\./, "");
  if (host === site) return { source: "Direct", channel: "direct", internal: true };

  // Android apps send referrers like "android-app://com.google.android.gm".
  const rule = RULES.find((r) => r.match.test(host));
  if (rule) return { source: rule.name, channel: rule.channel, internal: false };
  return { source: prettyHost(host), channel: "referral", internal: false };
}

export interface UaInfo {
  device: Device;
  browser: string;
  os: string;
  bot: boolean;
}

const BOT_RE =
  /bot\b|bot\/|crawl|spider|slurp|mediapartners|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|preview|facebookexternalhit|embedly|quora link|vercel|curl\/|wget\/|python-|python\/|axios\/|node-fetch|go-http|java\/|okhttp|httpclient|scrapy|phantomjs|puppeteer|playwright/i;

/** Small user-agent parser — good enough for dashboard breakdowns. */
export function parseUserAgent(ua: string | null | undefined): UaInfo {
  const s = ua ?? "";
  const bot = !s || BOT_RE.test(s);

  const tablet = /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(s);
  const mobile = !tablet && /Mobi|iPhone|iPod|Android.*Mobile|Windows Phone/i.test(s);
  const device: Device = tablet ? "tablet" : mobile ? "mobile" : "desktop";

  const browser = /Edg\//.test(s)
    ? "Edge"
    : /OPR\/|Opera/.test(s)
      ? "Opera"
      : /SamsungBrowser/.test(s)
        ? "Samsung Internet"
        : /Firefox\/|FxiOS/.test(s)
          ? "Firefox"
          : /CriOS|Chrome\//.test(s)
            ? "Chrome"
            : /Safari\//.test(s)
              ? "Safari"
              : "Other";

  const os = /Windows/.test(s)
    ? "Windows"
    : /iPhone|iPad|iPod/.test(s)
      ? "iOS"
      : /Android/.test(s)
        ? "Android"
        : /Mac OS X|Macintosh/.test(s)
          ? "macOS"
          : /CrOS/.test(s)
            ? "ChromeOS"
            : /Linux/.test(s)
              ? "Linux"
              : "Other";

  return { device, browser, os, bot };
}

const SOCIAL_HOST_RE =
  /(^|\.)(linkedin\.com|instagram\.com|x\.com|twitter\.com|threads\.(net|com)|facebook\.com|youtube\.com|github\.com|behance\.net|dribbble\.com)$/;

/**
 * Decides whether a link is a conversion call-to-action and which kind.
 * Returns null for ordinary navigation links.
 */
export function classifyCta(href: string, label: string, siteOrigin: string): CtaKind | null {
  const raw = href.trim();
  if (/^mailto:/i.test(raw)) return "email";
  if (/^tel:/i.test(raw)) return "phone";

  let url: URL;
  try {
    url = new URL(raw, siteOrigin);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (host === "wa.me" || host === "api.whatsapp.com" || host === "web.whatsapp.com") {
    return "whatsapp";
  }

  const siteHost = hostOf(siteOrigin);
  if (host === siteHost) {
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (path === "/contact")
      return /book|call|strategy|schedule/i.test(label) ? "book_call" : "contact";
    if (path === "/startup") return "startup";
    if (path === "/hire" || path.startsWith("/hire/")) return "hire";
    return null;
  }

  if (SOCIAL_HOST_RE.test(host)) return "social";
  return null;
}
