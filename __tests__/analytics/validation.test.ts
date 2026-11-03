/**
 * @jest-environment node
 */
import { cleanPath, parseAttribution, parseEventBatch } from "@/lib/analytics/validation";

const base = {
  sid: "abcdefgh1234",
  pv: "pv12345678",
  path: "/",
  source: "Google",
  channel: "search",
};

describe("parseEventBatch", () => {
  it("keeps valid events and drops unknown types or missing ids", () => {
    const events = parseEventBatch({
      events: [
        { ...base, type: "pageview", landing: true, referrerHost: "google.com" },
        { ...base, type: "hack" },
        { ...base, type: "scroll", sid: "short" },
        { ...base, type: "cta", kind: "book_call", label: "Book a Call", section: "hero" },
        { ...base, type: "cta", kind: "evil" },
      ],
    });
    expect(events.map((e) => e.type)).toEqual(["pageview", "cta"]);
    expect(events[0]).toMatchObject({ landing: true, referrerHost: "google.com" });
  });

  it("clamps numbers and caps strings", () => {
    const [scroll, engage, cta] = parseEventBatch({
      events: [
        { ...base, type: "scroll", depth: 250 },
        { ...base, type: "engage", ms: 1e12, depth: -5 },
        { ...base, type: "cta", kind: "contact", label: "x".repeat(500) },
      ],
    });
    expect(scroll.depth).toBe(100);
    expect(engage.ms).toBe(6 * 60 * 60 * 1000);
    expect(engage.depth).toBe(0);
    expect(cta.label).toHaveLength(80);
  });

  it("falls back to safe defaults for source/channel", () => {
    const [e] = parseEventBatch({
      events: [{ ...base, type: "pageview", channel: "nope", source: 5 }],
    });
    expect(e).toMatchObject({ channel: "direct", source: "Direct" });
  });

  it("limits batch size and rejects non-objects", () => {
    const many = Array.from({ length: 50 }, () => ({ ...base, type: "pageview" }));
    expect(parseEventBatch({ events: many })).toHaveLength(20);
    expect(parseEventBatch(null)).toEqual([]);
    expect(parseEventBatch([1, 2])).toEqual([]);
  });

  it("rejects invalid section names", () => {
    expect(
      parseEventBatch({ events: [{ ...base, type: "section", section: "<script>" }] })
    ).toEqual([]);
  });
});

describe("cleanPath", () => {
  it("accepts same-site paths and strips query/hash", () => {
    expect(cleanPath("/services?utm_source=x#top")).toBe("/services");
    expect(cleanPath("/")).toBe("/");
  });
  it("rejects absolute, protocol-relative and script URLs", () => {
    expect(cleanPath("https://evil.com")).toBeUndefined();
    expect(cleanPath("//evil.com")).toBeUndefined();
    expect(cleanPath("javascript:alert(1)")).toBeUndefined();
    expect(cleanPath("/\\evil")).toBeUndefined();
  });
});

describe("parseAttribution", () => {
  it("accepts a valid attribution and drops junk", () => {
    expect(
      parseAttribution({
        sid: "abcdefgh1234",
        source: "ChatGPT",
        channel: "ai",
        landingPage: "/services",
        utmSource: "chatgpt.com",
        extra: "ignored",
      })
    ).toEqual({
      sid: "abcdefgh1234",
      source: "ChatGPT",
      channel: "ai",
      landingPage: "/services",
      utmSource: "chatgpt.com",
    });
  });
  it("returns undefined without a session id or source", () => {
    expect(parseAttribution({ source: "Google" })).toBeUndefined();
    expect(parseAttribution("nope")).toBeUndefined();
  });
});
