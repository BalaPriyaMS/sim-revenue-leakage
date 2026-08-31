import { api } from "@/lib/api-client";
import type { QueryConfig } from "@/lib/react-query";
import { queryOptions, useQuery } from "@tanstack/react-query";

export const getSummary = async (): Promise<Summary> => {
  return await api.get("/dashboard/summary");
};

const queryKey = "dashboard-summary";

export const getSummaryOptions = () => {
  return queryOptions({
    queryKey: [queryKey],
    queryFn: () => getSummary(),
  });
};

type UseGetSummaryOptions = {
  queryConfig?: QueryConfig<typeof getSummaryOptions>;
};

export const useGetSummary = ({ queryConfig }: UseGetSummaryOptions = {}) => {
  return useQuery({
    ...getSummaryOptions(),
    ...queryConfig,
  });
};
