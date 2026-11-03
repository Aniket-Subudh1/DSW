/**
 * @jest-environment node
 */
import { createSessionToken, verifySessionToken } from "@/lib/admin/session";

const SECRET = "test-secret-that-is-definitely-longer-than-32-chars";

describe("admin session tokens", () => {
  const originalSecret = process.env.ADMIN_SESSION_SECRET;

  beforeEach(() => {
    process.env.ADMIN_SESSION_SECRET = SECRET;
  });

  afterAll(() => {
    process.env.ADMIN_SESSION_SECRET = originalSecret;
    jest.useRealTimers();
  });

  it("round-trips a valid token", async () => {
    const token = await createSessionToken("Admin");
    const payload = await verifySessionToken(token);
    expect(payload?.sub).toBe("Admin");
    expect(payload!.exp).toBeGreaterThan(payload!.iat);
  });

  it("rejects missing and malformed tokens", async () => {
    await expect(verifySessionToken(undefined)).resolves.toBeNull();
    await expect(verifySessionToken("")).resolves.toBeNull();
    await expect(verifySessionToken("abc")).resolves.toBeNull();
    await expect(verifySessionToken("a.b.c")).resolves.toBeNull();
    await expect(verifySessionToken("!!!.???")).resolves.toBeNull();
  });

  it("rejects a tampered payload", async () => {
    const token = await createSessionToken("Admin");
    const [, signature] = token.split(".");
    const forged = Buffer.from(
      JSON.stringify({ sub: "Attacker", iat: 0, exp: 9_999_999_999 })
    ).toString("base64url");
    await expect(verifySessionToken(`${forged}.${signature}`)).resolves.toBeNull();
  });

  it("rejects tokens signed with a different secret", async () => {
    const token = await createSessionToken("Admin");
    process.env.ADMIN_SESSION_SECRET = "another-secret-that-is-also-longer-than-32";
    await expect(verifySessionToken(token)).resolves.toBeNull();
  });

  it("rejects expired tokens", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const token = await createSessionToken("Admin");
    jest.setSystemTime(new Date("2026-01-09T00:00:00Z")); // 8 days later
    await expect(verifySessionToken(token)).resolves.toBeNull();
    jest.useRealTimers();
  });

  it("throws when the secret is too short", async () => {
    process.env.ADMIN_SESSION_SECRET = "short";
    await expect(createSessionToken("Admin")).rejects.toThrow(/ADMIN_SESSION_SECRET/);
  });
});
