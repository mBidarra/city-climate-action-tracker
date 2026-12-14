import { createHmac, timingSafeEqual } from "node:crypto";
export function sign(
  token: string,
  city: number,
  confirmation: string,
  text: string,
  deadline: number | null,
) {
  return (
    createHmac("sha256", token)
      .update(JSON.stringify([city, confirmation, text, deadline]))
      .digest("base64url") +
    "." +
    (deadline ?? "")
  );
}
export function verify(
  token: string,
  city: number,
  confirmation: string,
  text: string,
  proof: string | undefined,
  year: number,
  confirmed: boolean,
) {
  if (!proof) return false;
  const deadline = Number(proof.split(".")[1]) || null;
  const expected = Buffer.from(sign(token, city, confirmation, text, deadline)),
    provided = Buffer.from(proof);
  return (
    expected.length === provided.length &&
    timingSafeEqual(expected, provided) &&
    (deadline !== year || confirmed)
  );
}
