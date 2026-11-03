/**
 * @jest-environment node
 */
import { csvCell, leadsToCsv, parseLeadQuery } from "@/lib/leads/query";
import { normalisePhone, safeHttpUrl, type Lead } from "@/lib/leads/types";

describe("parseLeadQuery", () => {
  it("applies defaults", () => {
    expect(parseLeadQuery(new URLSearchParams())).toEqual({
      q: undefined,
      status: undefined,
      type: undefined,
      revenue: undefined,
      stage: undefined,
      from: undefined,
      to: undefined,
      sort: "newest",
      page: 1,
      pageSize: 20,
    });
  });

  it("whitelists enum filters and clamps numbers", () => {
    const q = parseLeadQuery(
      new URLSearchParams({
        q: "  acme  ",
        status: "won",
        type: "startup",
        revenue: "Pre-revenue",
        stage: "Series A",
        sort: "oldest",
        page: "3",
        pageSize: "5000",
      })
    );
    expect(q).toMatchObject({
      q: "acme",
      status: "won",
      type: "startup",
      revenue: "Pre-revenue",
      stage: "Series A",
      sort: "oldest",
      page: 3,
      pageSize: 100,
    });
  });

  it("drops invalid values", () => {
    const q = parseLeadQuery(
      new URLSearchParams({
        status: "hacked",
        type: "{$ne:1}",
        revenue: "lots",
        from: "not-a-date",
        page: "-2",
        pageSize: "abc",
      })
    );
    expect(q.status).toBeUndefined();
    expect(q.type).toBeUndefined();
    expect(q.revenue).toBeUndefined();
    expect(q.from).toBeUndefined();
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
  });

  it("normalises dates to ISO and caps search length", () => {
    const q = parseLeadQuery(
      new URLSearchParams({ from: "2026-05-30T13:41:35+05:30", q: "x".repeat(500) })
    );
    expect(q.from).toBe("2026-05-30T08:11:35.000Z");
    expect(q.q).toHaveLength(100);
  });
});

describe("CSV export", () => {
  it("escapes quotes, commas and newlines", () => {
    expect(csvCell('say "hi", ok')).toBe('"say ""hi"", ok"');
    expect(csvCell("line1\nline2")).toBe('"line1\nline2"');
    expect(csvCell("plain")).toBe("plain");
  });

  it("neutralises spreadsheet formulas", () => {
    expect(csvCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
    expect(csvCell("+1")).toBe("'+1");
    expect(csvCell("-1")).toBe("'-1");
    expect(csvCell("@cmd")).toBe("'@cmd");
  });

  it("produces a header and one row per lead", () => {
    const lead: Lead = {
      id: "1780148495325-q2mqb8",
      type: "enterprise",
      status: "new",
      name: "Xandra Adkins",
      email: "x@example.com",
      company: "Hartman and Herman Inc",
      role: "CEO",
      revenue: "Pre-revenue",
      notes: [],
      submittedAt: "2026-05-30T13:41:35.325Z",
    };
    const csv = leadsToCsv([lead]);
    expect(csv.startsWith("﻿ID,Submitted At,Type,Status,Name")).toBe(true);
    const lines = csv.split("\r\n");
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain("Xandra Adkins");
  });
});

describe("safeHttpUrl", () => {
  it("accepts http(s) URLs and bare domains", () => {
    expect(safeHttpUrl("https://www.linkedin.com/in/xanderad12")).toBe(
      "https://www.linkedin.com/in/xanderad12"
    );
    expect(safeHttpUrl("linkedin.com/in/someone")).toBe("https://linkedin.com/in/someone");
  });

  it("rejects dangerous or invalid URLs", () => {
    expect(safeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpUrl("data:text/html,hi")).toBeNull();
    expect(safeHttpUrl("JAVASCRIPT:alert(1)")).toBeNull();
    expect(safeHttpUrl("")).toBeNull();
    expect(safeHttpUrl(undefined)).toBeNull();
    expect(safeHttpUrl("http://")).toBeNull();
  });
});

describe("normalisePhone", () => {
  it("builds tel and WhatsApp forms", () => {
    expect(normalisePhone("+91 98765-43210")).toEqual({ tel: "+919876543210", wa: "919876543210" });
    expect(normalisePhone("(555) 123 4567")).toEqual({ tel: "5551234567", wa: "5551234567" });
  });

  it("rejects implausible numbers", () => {
    expect(normalisePhone("123")).toBeNull();
    expect(normalisePhone("abc")).toBeNull();
    expect(normalisePhone(undefined)).toBeNull();
  });
});
