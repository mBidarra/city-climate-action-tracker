import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { teamState, UserError } from "../../src/repository";
import { Team } from "../../ui/multi";
export const metadata = {
  title: "City team · Climate Tracker",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ city?: string; view?: string }>;
}) {
  const { city, view } = await searchParams;
  const token = (await cookies()).get("oef-session")?.value;
  if (!token) redirect("/login");
  const state = await teamState(token, Number(city) || null).catch((e) => {
    if (e instanceof UserError) redirect("/login");
    throw e;
  });
  return (
    <Team
      state={state}
      directory={view === "accounts"}
      projection={view === "projection"}
    />
  );
}
