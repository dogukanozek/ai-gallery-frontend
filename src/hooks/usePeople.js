import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  bulkDeletePeople,
  deletePerson,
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

export function useDeletePerson() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (clusterId) => deletePerson(clusterId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["people"] });
      queryClient.invalidateQueries({ queryKey: ["photos"] });
    },
  });
}

export function useBulkDeletePeople() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (clusterIds) => bulkDeletePeople(clusterIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["people"] });
      queryClient.invalidateQueries({ queryKey: ["photos"] });
    },
  });
}
