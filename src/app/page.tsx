import { getExplorerRoutes } from "@/lib/data/explorer";
import ExplorerPage from "@/components/explorer/ExplorerPage";

export default async function Home() {
  const routes = await getExplorerRoutes();
  return <ExplorerPage routes={routes} />;
}
