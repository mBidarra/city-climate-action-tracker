import { publicCities, publicReport } from "../src/repository";
import { HomePage } from "../ui/home";
import { cityID } from "../src/contracts";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ city?: string }>;
}) {
  const id = cityID.safeParse(Number((await searchParams).city));
  const [cities, report] = await Promise.all([
    publicCities(),
    id.success ? publicReport(id.data) : null,
  ]);
  return <HomePage cities={cities} report={report} />;
}
