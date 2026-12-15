import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  fetchPeople,
  mergePeople,
  reclusterPeople,
  renamePerson,
} from "../api/people";

export function usePeople() {
  return useInfiniteQuery({
    queryKey: ["people"],
    queryFn: ({ pageParam }) => fetchPeople({ cursor: pageParam || null }),
    initialPageParam: null,
    getNextPageParam: (lastPage) => lastPage.nextCursor || undefined,
  });
}

export function useRenamePerson() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ clusterId, name }) => renamePerson(clusterId, name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["people"] });
      queryClient.invalidateQueries({ queryKey: ["photos"] });
    },
  });
}

export function useMergePeople() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ targetClusterId, sourceClusterIds }) =>
      mergePeople(targetClusterId, sourceClusterIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["people"] });
      queryClient.invalidateQueries({ queryKey: ["photos"] });
    },
  });
}


export function useReclusterPeople() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload = {}) => reclusterPeople(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["people"] });
      queryClient.invalidateQueries({ queryKey: ["photos"] });
    },
  });
}
