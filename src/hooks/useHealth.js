import { useQuery } from "@tanstack/react-query";
import { fetchHealthStatus } from "../api/health";

export function useHealth() {
  return useQuery({
    queryKey: ["system", "health"],
    queryFn: () => fetchHealthStatus(),
    refetchInterval: 30000,
    retry: 1,
  });
}
