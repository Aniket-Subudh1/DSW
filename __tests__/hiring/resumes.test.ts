/**
 * @jest-environment node
 */
import { buildResumeKey, isResumeKey } from "@/lib/hiring/resumes";

describe("resume keys", () => {
  const jobId = "3f2b8c1e-1d2a-4b5c-9e8f-0a1b2c3d4e5f";

  it("builds unique keys under resumes/<jobId>/", () => {
    const a = buildResumeKey(jobId, "1700000000000-abc123", "Asha_CV.pdf");
    const b = buildResumeKey(jobId, "1700000000000-abc123", "Asha_CV.pdf");
    expect(a).toMatch(
      new RegExp(`^resumes/${jobId}/1700000000000-abc123-[0-9a-f]{8}/Asha_CV\\.pdf$`)
    );
    expect(a).not.toBe(b);
    expect(isResumeKey(a)).toBe(true);
  });

  it("only accepts keys we created", () => {
    expect(isResumeKey("resumes/x/cv.pdf")).toBe(true);
    expect(isResumeKey("other/cv.pdf")).toBe(false);
    expect(isResumeKey("resumes/../secrets.txt")).toBe(false);
    expect(isResumeKey("resumes/a b.pdf")).toBe(false);
    expect(isResumeKey("https://bucket.s3.amazonaws.com/resumes/x.pdf")).toBe(false);
    expect(isResumeKey(undefined)).toBe(false);
  });
});
