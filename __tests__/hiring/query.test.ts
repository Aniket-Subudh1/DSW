/**
 * @jest-environment node
 */
import { applicationsToCsv, parseApplicationQuery } from "@/lib/hiring/query";
import type { Application } from "@/lib/hiring/types";

describe("parseApplicationQuery", () => {
  it("applies defaults (10 per page)", () => {
    expect(parseApplicationQuery(new URLSearchParams())).toEqual({
      q: undefined,
      status: undefined,
      jobId: undefined,
      from: undefined,
      to: undefined,
      sort: "newest",
      page: 1,
      pageSize: 10,
    });
  });

  it("whitelists status and job id, clamps numbers", () => {
    const q = parseApplicationQuery(
      new URLSearchParams({
        q: "  asha ",
        status: "interview",
        jobId: "3f2b8c1e-1d2a-4b5c-9e8f-0a1b2c3d4e5f",
        page: "2",
        pageSize: "999",
      })
    );
    expect(q).toMatchObject({
      q: "asha",
      status: "interview",
      jobId: "3f2b8c1e-1d2a-4b5c-9e8f-0a1b2c3d4e5f",
      page: 2,
      pageSize: 100,
    });
  });

  it("drops invalid values", () => {
    const q = parseApplicationQuery(
      new URLSearchParams({ status: "won", jobId: "{$ne:null}", page: "-1" })
    );
    expect(q.status).toBeUndefined();
    expect(q.jobId).toBeUndefined();
    expect(q.page).toBe(1);
  });
});

describe("applicationsToCsv", () => {
  it("escapes values and neutralises formulas", () => {
    const app: Application = {
      id: "1700000000000-abc123",
      jobId: "3f2b8c1e-1d2a-4b5c-9e8f-0a1b2c3d4e5f",
      jobTitle: "Dev, Frontend",
      status: "new",
      name: '=HYPERLINK("x")',
      email: "a@b.co",
      phone: "+91 98765 43210",
      resume: {
        key: "resumes/x/cv.pdf",
        filename: "cv.pdf",
        contentType: "application/pdf",
        size: 1,
      },
      notes: [],
      submittedAt: "2026-11-03T00:00:00.000Z",
    };
    const csv = applicationsToCsv([app]);
    const [, row] = csv.replace(/^﻿/, "").split("\r\n");
    expect(row).toContain('"Dev, Frontend"');
    expect(row).toContain('"\'=HYPERLINK(""x"")"');
    expect(row).toContain("'+91 98765 43210");
  });
});
