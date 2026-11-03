/**
 * @jest-environment node
 */
import { RESUME_MAX_BYTES, slugify } from "@/lib/hiring/types";
import {
  parseApplicationFields,
  parseJobInput,
  safeResumeFilename,
  sniffResumeType,
  validateResume,
} from "@/lib/hiring/validation";

const bytes = (...values: number[]) => new Uint8Array([...values, 0, 0, 0, 0, 0, 0, 0, 0]);
const PDF = bytes(0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37); // %PDF-1.7
const DOCX = bytes(0x50, 0x4b, 0x03, 0x04);
const DOC = bytes(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1);
const EXE = bytes(0x4d, 0x5a, 0x90, 0x00); // MZ

describe("slugify", () => {
  it("makes URL-safe slugs", () => {
    expect(slugify("Senior React Dev (Remote)")).toBe("senior-react-dev-remote");
    expect(slugify("  Café — Ops / HR  ")).toBe("cafe-ops-hr");
    expect(slugify("!!!")).toBe("job");
  });

  it("caps the length without a trailing dash", () => {
    const slug = slugify("a ".repeat(100));
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug.endsWith("-")).toBe(false);
  });
});

describe("parseJobInput", () => {
  const base = { title: "Dev", location: "Remote", summary: "Build things" };

  it("requires title, location and summary", () => {
    expect(parseJobInput({ ...base, title: " " })).toEqual({
      ok: false,
      error: "Job title is required.",
    });
    expect(parseJobInput({ ...base, location: "" }).ok).toBe(false);
    expect(parseJobInput({ ...base, summary: undefined }).ok).toBe(false);
  });

  it("whitelists enums and falls back to defaults", () => {
    const r = parseJobInput({ ...base, workMode: "moon", employmentType: "volunteer" });
    expect(r.ok && r.value.workMode).toBe("remote");
    expect(r.ok && r.value.employmentType).toBe("full-time");
  });

  it("cleans lists: trims, drops empties/non-strings, caps count and length", () => {
    const r = parseJobInput({
      ...base,
      requirements: ["  React  ", "", 42, { $gt: 1 }, "x".repeat(1000), ...Array(30).fill("TS")],
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.requirements[0]).toBe("React");
    expect(r.value.requirements[1]).toHaveLength(400);
    expect(r.value.requirements).toHaveLength(20);
    expect(r.value.perks).toEqual([]);
  });

  it("ignores unknown keys and strips control characters", () => {
    const r = parseJobInput({ ...base, title: "Dev\u0000\u0007Ops", status: "open", id: "x" });
    expect(r.ok && r.value.title).toBe("Dev  Ops");
    expect(r.ok && "status" in r.value).toBe(false);
  });

  it("keeps newlines in the summary", () => {
    const r = parseJobInput({ ...base, summary: "Line 1\r\nLine 2" });
    expect(r.ok && r.value.summary).toBe("Line 1\nLine 2");
  });
});

describe("parseApplicationFields", () => {
  const valid: Record<string, string> = {
    name: "Asha Rao",
    email: "Asha@Example.com",
    phone: "+91 98765 43210",
  };
  const parse = (extra: Record<string, unknown> = {}) =>
    parseApplicationFields((k) => ({ ...valid, ...extra })[k]);

  it("accepts the required fields and normalises email", () => {
    const r = parse();
    expect(r).toEqual({
      ok: true,
      value: { name: "Asha Rao", email: "asha@example.com", phone: "+91 98765 43210" },
    });
  });

  it("rejects bad email and phone", () => {
    expect(parse({ email: "nope" }).ok).toBe(false);
    expect(parse({ phone: "123" }).ok).toBe(false);
  });

  it("validates URLs and blocks javascript:", () => {
    expect(parse({ linkedin: "javascript:alert(1)" }).ok).toBe(false);
    const r = parse({ portfolio: "github.com/asha" });
    expect(r.ok && r.value.portfolio).toBe("https://github.com/asha");
  });

  it("bounds years of experience", () => {
    expect(parse({ experienceYears: "-1" }).ok).toBe(false);
    expect(parse({ experienceYears: "99" }).ok).toBe(false);
    const r = parse({ experienceYears: "2.5" });
    expect(r.ok && r.value.experienceYears).toBe(2.5);
  });
});

describe("resume validation", () => {
  it("sniffs real file types from magic bytes", () => {
    expect(sniffResumeType(PDF)).toBe("pdf");
    expect(sniffResumeType(DOCX)).toBe("docx");
    expect(sniffResumeType(DOC)).toBe("doc");
    expect(sniffResumeType(EXE)).toBeNull();
  });

  it("accepts a real PDF and sets the content type from the sniffed type", () => {
    expect(validateResume(PDF, "My CV.pdf")).toEqual({
      ok: true,
      value: { filename: "My_CV.pdf", contentType: "application/pdf", size: PDF.byteLength },
    });
  });

  it("rejects a renamed executable", () => {
    expect(validateResume(EXE, "resume.pdf").ok).toBe(false);
  });

  it("rejects a PDF that claims to be something else, and a Word file named .pdf", () => {
    expect(validateResume(PDF, "resume.exe").ok).toBe(false);
    expect(validateResume(DOCX, "resume.pdf").ok).toBe(false);
  });

  it("accepts Word files with either Word extension", () => {
    const r = validateResume(DOC, "cv.docx");
    expect(r.ok && r.value).toMatchObject({
      filename: "cv.doc",
      contentType: "application/msword",
    });
  });

  it("rejects empty and oversize files", () => {
    expect(validateResume(new Uint8Array(), "cv.pdf").ok).toBe(false);
    const big = new Uint8Array(RESUME_MAX_BYTES + 1);
    big.set(PDF);
    expect(validateResume(big, "cv.pdf")).toEqual({
      ok: false,
      error: "Resume must be 4 MB or smaller.",
    });
  });

  it("sanitises filenames", () => {
    expect(safeResumeFilename("../../etc/passwd.pdf", "pdf")).toBe("etc_passwd.pdf");
    expect(safeResumeFilename('a"b<c>.docx', "docx")).toBe("a_b_c.docx");
    expect(safeResumeFilename(".pdf", "pdf")).toBe("resume.pdf");
  });
});
