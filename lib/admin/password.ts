import { scrypt, timingSafeEqual } from "node:crypto";

/**
 * Verifies a password against ADMIN_PASSWORD_HASH.
 *
 * Hash format (generate with `npm run admin:hash-password`):
 *   scrypt:<salt hex>:<derived key hex>
 */
const KEY_LENGTH = 64;

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, (err, key) => (err ? reject(err) : resolve(key)));
  });
}

export async function verifyAdminPassword(password: string): Promise<boolean> {
  const stored = process.env.ADMIN_PASSWORD_HASH;
  if (!stored) {
    throw new Error("ADMIN_PASSWORD_HASH is not configured.");
  }

  const [scheme, saltHex, hashHex] = stored.split(":");
  if (scheme !== "scrypt" || !saltHex || !hashHex) {
    throw new Error("ADMIN_PASSWORD_HASH has an invalid format.");
  }

  const expected = Buffer.from(hashHex, "hex");
  if (expected.length !== KEY_LENGTH) {
    throw new Error("ADMIN_PASSWORD_HASH has an invalid key length.");
  }

  const actual = await deriveKey(password, Buffer.from(saltHex, "hex"));
  return timingSafeEqual(actual, expected);
}
