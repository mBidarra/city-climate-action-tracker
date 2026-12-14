"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { authenticate, revoke, consume } from "../src/repository";
import { credentials } from "../src/contracts";

export async function signIn(email: string, password: string) {
  const input = credentials.safeParse({ email, password });
  if (!input.success) return false;
  const head = await headers();
  const ip =
    head.get("x-real-ip") ??
    head.get("x-forwarded-for")?.split(",")[0] ??
    "local";
  if (
    !(await consume("login-ip:" + ip, 40)) ||
    !(await consume("login-user:" + input.data.email, 12))
  )
    return false;
  const ticket = await authenticate(input.data.email, input.data.password);
  if (!ticket) return false;
  const jar = await cookies();
  await revoke(jar.get("oef-session")?.value);
  jar.set("oef-session", ticket, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: !!process.env.VERCEL || head.get("x-forwarded-proto") === "https",
    maxAge: 28800,
  });
  return true;
}
export async function signOut() {
  const jar = await cookies();
  await revoke(jar.get("oef-session")?.value);
  jar.delete("oef-session");
  redirect("/login");
}
