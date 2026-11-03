/**
 * @jest-environment node
 */
import { randomBytes, scryptSync } from "node:crypto";
import { verifyAdminPassword } from "@/lib/admin/password";

function hash(password: string) {
  const salt = randomBytes(16);
  return `scrypt:${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`;
}

describe("verifyAdminPassword", () => {
  const original = process.env.ADMIN_PASSWORD_HASH;
  afterAll(() => {
    process.env.ADMIN_PASSWORD_HASH = original;
  });

  it("accepts the correct password and rejects others", async () => {
    process.env.ADMIN_PASSWORD_HASH = hash("correct horse battery staple");
    await expect(verifyAdminPassword("correct horse battery staple")).resolves.toBe(true);
    await expect(verifyAdminPassword("wrong password")).resolves.toBe(false);
    await expect(verifyAdminPassword("")).resolves.toBe(false);
  });

  it("throws on missing or malformed configuration", async () => {
    delete process.env.ADMIN_PASSWORD_HASH;
    await expect(verifyAdminPassword("x")).rejects.toThrow(/not configured/);
    process.env.ADMIN_PASSWORD_HASH = "plaintext";
    await expect(verifyAdminPassword("x")).rejects.toThrow(/invalid format/);
    process.env.ADMIN_PASSWORD_HASH = "scrypt:abcd:abcd";
    await expect(verifyAdminPassword("x")).rejects.toThrow(/key length/);
  });
});
