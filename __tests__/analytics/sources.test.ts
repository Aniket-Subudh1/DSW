/**
 * @jest-environment node
 */
import { classifyCta, classifySource, parseUserAgent } from "@/lib/analytics/sources";

const site = "www.devsomeware.com";
const cs = (referrer: string, utmSource?: string) =>
  classifySource({ referrer, utmSource, siteHost: site });

describe("classifySource", () => {
  it("recognises AI assistants by referrer and by utm_source", () => {
    expect(cs("https://chatgpt.com/")).toMatchObject({ source: "ChatGPT", channel: "ai" });
    expect(cs("", "chatgpt.com")).toMatchObject({ source: "ChatGPT", channel: "ai" });
    expect(cs("https://www.perplexity.ai/search?q=x")).toMatchObject({
      source: "Perplexity",
      channel: "ai",
    });
    expect(cs("https://gemini.google.com/app")).toMatchObject({ source: "Gemini", channel: "ai" });
    expect(cs("https://claude.ai/chat/1")).toMatchObject({ source: "Claude", channel: "ai" });
    expect(cs("https://copilot.microsoft.com/")).toMatchObject({
      source: "Copilot",
      channel: "ai",
    });
  });

  it("recognises search engines, including country domains", () => {
    expect(cs("https://www.google.co.in/")).toMatchObject({ source: "Google", channel: "search" });
    expect(cs("https://www.google.com/")).toMatchObject({ source: "Google", channel: "search" });
    expect(cs("https://www.bing.com/search")).toMatchObject({ source: "Bing", channel: "search" });
    expect(cs("https://duckduckgo.com/")).toMatchObject({
      source: "DuckDuckGo",
      channel: "search",
    });
  });

  it("does not confuse Gemini with Google search", () => {
    expect(cs("https://gemini.google.com/").source).toBe("Gemini");
  });

  it("recognises social networks and short links", () => {
    expect(cs("https://lnkd.in/abc")).toMatchObject({ source: "LinkedIn", channel: "social" });
    expect(cs("https://www.linkedin.com/feed/")).toMatchObject({
      source: "LinkedIn",
      channel: "social",
    });
    expect(cs("https://t.co/xyz")).toMatchObject({ source: "X / Twitter", channel: "social" });
    expect(cs("https://l.instagram.com/")).toMatchObject({
      source: "Instagram",
      channel: "social",
    });
  });

  it("treats unknown sites as referrals and no referrer as direct", () => {
    expect(cs("https://blog.example.org/post")).toMatchObject({
      source: "blog.example.org",
      channel: "referral",
    });
    expect(cs("")).toMatchObject({ source: "Direct", channel: "direct", internal: false });
  });

  it("flags internal navigation so the session keeps its original source", () => {
    expect(cs("https://www.devsomeware.com/services")).toMatchObject({ internal: true });
    expect(cs("https://devsomeware.com/")).toMatchObject({ internal: true });
  });

  it("lets utm_source win and marks unknown utm sources as campaigns", () => {
    expect(cs("https://www.google.com/", "linkedin")).toMatchObject({
      source: "LinkedIn",
      channel: "social",
    });
    expect(cs("", "newsletter-nov")).toMatchObject({
      source: "newsletter-nov",
      channel: "campaign",
    });
  });
});

describe("parseUserAgent", () => {
  it("parses common devices", () => {
    expect(
      parseUserAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"
      )
    ).toEqual({ device: "mobile", browser: "Safari", os: "iOS", bot: false });
    expect(
      parseUserAgent(
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36"
      )
    ).toEqual({ device: "mobile", browser: "Chrome", os: "Android", bot: false });
    expect(
      parseUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36 Edg/130.0"
      )
    ).toEqual({ device: "desktop", browser: "Edge", os: "Windows", bot: false });
    expect(
      parseUserAgent(
        "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1"
      ).device
    ).toBe("tablet");
  });

  it("detects bots and empty user agents", () => {
    expect(
      parseUserAgent("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)").bot
    ).toBe(true);
    expect(parseUserAgent("Mozilla/5.0 (Windows NT 10.0) HeadlessChrome/130.0").bot).toBe(true);
    expect(parseUserAgent("curl/8.4.0").bot).toBe(true);
    expect(parseUserAgent("").bot).toBe(true);
  });
});

describe("classifyCta", () => {
  const origin = "https://www.devsomeware.com";
  it("classifies contact links by label", () => {
    expect(classifyCta("/contact", "Book a Call", origin)).toBe("book_call");
    expect(classifyCta("/contact", "Book a Strategy Call", origin)).toBe("book_call");
    expect(classifyCta("/contact", "Get in touch →", origin)).toBe("contact");
    expect(classifyCta("https://www.devsomeware.com/contact/", "Contact Us", origin)).toBe(
      "contact"
    );
  });

  it("classifies other conversion links", () => {
    expect(classifyCta("/startup", "Start here", origin)).toBe("startup");
    expect(classifyCta("mailto:hello@devsomeware.com", "email", origin)).toBe("email");
    expect(classifyCta("tel:+919999999999", "Call", origin)).toBe("phone");
    expect(classifyCta("https://wa.me/919999999999", "WhatsApp", origin)).toBe("whatsapp");
    expect(classifyCta("https://www.linkedin.com/company/devsomeware/", "LinkedIn", origin)).toBe(
      "social"
    );
    expect(classifyCta("/hire/frontend-engineer", "View role", origin)).toBe("hire");
  });

  it("ignores ordinary navigation", () => {
    expect(classifyCta("/services", "Services", origin)).toBeNull();
    expect(classifyCta("https://example.com", "Example", origin)).toBeNull();
    expect(classifyCta("#roles", "Roles", origin)).toBeNull();
  });
});
