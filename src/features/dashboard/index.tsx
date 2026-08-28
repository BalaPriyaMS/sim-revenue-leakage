import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { queryConfig } from "@/lib/react-query";
import DashboardContainer from "./components/dashboard-container";

const queryClient = new QueryClient({ defaultOptions: queryConfig });

export const Dashboard = () => (
  <QueryClientProvider client={queryClient}>
    <DashboardContainer />
  </QueryClientProvider>
);
