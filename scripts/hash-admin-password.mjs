#!/usr/bin/env node
/**
 * Generates values for ADMIN_PASSWORD_HASH and ADMIN_SESSION_SECRET.
 *
 * Usage:
 *   npm run admin:hash-password                 (prompts for the password, input hidden)
 *   npm run admin:hash-password -- "<password>"  (non-interactive; avoid in shared shells)
 */
import { randomBytes, scrypt } from "node:crypto";
import { createInterface } from "node:readline";

const MIN_LENGTH = 12;

function promptHidden(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (str) => {
      if (str.startsWith(question)) rl.output.write(str);
      else if (!/[\r\n]/.test(str)) rl.output.write("*");
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

const password = process.argv[2] ?? (await promptHidden("Admin password: "));

if (!password || password.length < MIN_LENGTH) {
  console.error(`Password must be at least ${MIN_LENGTH} characters.`);
  process.exit(1);
}

const salt = randomBytes(16);
const key = await new Promise((resolve, reject) =>
  scrypt(password, salt, 64, (err, derived) => (err ? reject(err) : resolve(derived)))
);

console.log("\nAdd these to your environment (.env.local and your hosting provider):\n");
console.log(`ADMIN_PASSWORD_HASH=scrypt:${salt.toString("hex")}:${key.toString("hex")}`);
console.log(`ADMIN_SESSION_SECRET=${randomBytes(32).toString("base64url")}`);
