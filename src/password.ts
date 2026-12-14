import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
function digest(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (err, key) => (err ? reject(err) : resolve(key)),
    ),
  );
}
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return salt + "." + (await digest(password, salt)).toString("hex");
}
export async function matches(password: string, stored: string | undefined) {
  const [salt, key] = stored?.split(".") ?? ["0".repeat(32), "0".repeat(128)];
  const actual = await digest(password, salt),
    expected = Buffer.from(key, "hex");
  return (
    actual.length === expected.length &&
    timingSafeEqual(actual, expected) &&
    !!stored
  );
}
