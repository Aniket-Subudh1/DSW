/**
 * @jest-environment node
 */
import { visitorId } from "@/lib/analytics/visitor";

describe("visitorId", () => {
  const ua = "Mozilla/5.0 Test";
  const day1 = new Date("2026-11-04T10:00:00Z");
  const day1Later = new Date("2026-11-04T22:00:00Z");
  const day2 = new Date("2026-11-05T01:00:00Z");

  it("is stable within a day and changes the next day", () => {
    expect(visitorId("203.0.113.7", ua, day1)).toBe(visitorId("203.0.113.7", ua, day1Later));
    expect(visitorId("203.0.113.7", ua, day1)).not.toBe(visitorId("203.0.113.7", ua, day2));
  });

  it("differs between visitors and never contains the IP", () => {
    const a = visitorId("203.0.113.7", ua, day1);
    expect(a).not.toBe(visitorId("203.0.113.8", ua, day1));
    expect(a).not.toContain("203");
    expect(a).toHaveLength(22);
  });
});
