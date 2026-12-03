import { useQuery } from "@tanstack/react-query";
import { maintenanceApi } from "@/api/maintenance";
import { queryKeys } from "@/lib/queryKeys";

/** Only an instance admin can update, so only they see "Check for update". */
export function useCanCheckForUpdate(): boolean {
  const query = useQuery({
    queryKey: queryKeys.maintenance,
    queryFn: maintenanceApi.status,
    retry: false,
    staleTime: 60_000,
  });
  return query.data?.canManage === true;
}
