import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { apiClient } from "../api/client";
import {
  bulkDeletePhotos,
  bulkFavoritePhotos,
  fetchAIStatus,
  fetchFilterOptions,
  fetchHybridSearchSession,
  fetchLibraryScanStatus,
  fetchPhotos,
  fetchSimilarFrames,
  hybridSearchPhotos,
  reprocessPhotos,
  togglePhotoFavorite,
  triggerLibraryScan,
} from "../api/photos";

export function useInfinitePhotos(filters = {}, { enabled = true } = {}) {
  return useInfiniteQuery({
    queryKey: ["photos", filters],
    queryFn: ({ pageParam, signal }) =>
      fetchPhotos({ ...filters, cursor: pageParam || null }, apiClient, signal),
    initialPageParam: null,
    getNextPageParam: (lastPage) => lastPage.nextCursor || undefined,
    enabled,
  });
}

function patchFavoriteInCache(queryClient, targetIds, isFavorite) {
  const idSet = new Set(targetIds);
  queryClient.setQueriesData({ queryKey: ["photos"] }, (old) => {
    if (!old) return old;
    if (Array.isArray(old.pages)) {
      return {
        ...old,
        pages: old.pages.map((page) => ({
          ...page,
          results: Array.isArray(page.results)
            ? page.results.map((p) =>
                idSet.has(p.id) ? { ...p, is_favorite: isFavorite } : p
              )
            : page.results,
        })),
      };
    }
    if (Array.isArray(old.results)) {
      return {
        ...old,
        results: old.results.map((p) =>
          idSet.has(p.id) ? { ...p, is_favorite: isFavorite } : p
        ),
      };
    }
    return old;
  });
}

export function useTogglePhotoFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ photoId, isFavorite }) =>
      togglePhotoFavorite(photoId, isFavorite),
    onMutate: async ({ photoId, isFavorite }) => {
      await queryClient.cancelQueries({ queryKey: ["photos"] });
      const snapshots = queryClient.getQueriesData({ queryKey: ["photos"] });
      patchFavoriteInCache(queryClient, [photoId], isFavorite);
      return { snapshots };
    },
    onError: (_err, _vars, context) => {
      for (const [key, data] of context?.snapshots || []) {
        queryClient.setQueryData(key, data);
      }
    },
  });
}

export function useBulkFavoritePhotos() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ photoIds, isFavorite }) =>
      bulkFavoritePhotos(photoIds, isFavorite),
    onMutate: async ({ photoIds, isFavorite }) => {
      await queryClient.cancelQueries({ queryKey: ["photos"] });
      const snapshots = queryClient.getQueriesData({ queryKey: ["photos"] });
      patchFavoriteInCache(queryClient, photoIds, isFavorite);
      return { snapshots };
    },
    onError: (_err, _vars, context) => {
      for (const [key, data] of context?.snapshots || []) {
        queryClient.setQueryData(key, data);
      }
    },
  });
}

export function useBulkDeletePhotos() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (photoIds) => bulkDeletePhotos(photoIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["photos"] });
      queryClient.invalidateQueries({ queryKey: ["albums"] });
      queryClient.invalidateQueries({ queryKey: ["people"] });
      queryClient.invalidateQueries({ queryKey: ["gallery", "ai-status"] });
      queryClient.invalidateQueries({ queryKey: ["gallery", "filter-options"] });
    },
  });
}

export function useReprocessPhotos() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload = {}) => reprocessPhotos(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["photos"] });
      queryClient.invalidateQueries({ queryKey: ["people"] });
      queryClient.invalidateQueries({ queryKey: ["gallery", "ai-status"] });
    },
  });
}

export function useHybridSearch(params, enabled = false) {
  const trimmed = (params?.query || "").trim();
  return useQuery({
    queryKey: ["photos", "hybrid", { ...params, query: trimmed }],
    queryFn: ({ signal }) =>
      hybridSearchPhotos({ ...params, query: trimmed }, apiClient, signal),
    enabled: Boolean(enabled && trimmed.length >= 2),
    placeholderData: keepPreviousData,
    staleTime: 15000,
  });
}

export function useHybridSearchSession(sessionId, enabled = false) {
  return useQuery({
    queryKey: ["photos", "hybrid-session", sessionId],
    queryFn: ({ signal }) =>
      fetchHybridSearchSession(sessionId, apiClient, signal),
    enabled: Boolean(enabled && sessionId),
    retry: 1,
    refetchInterval: (query) => {
      if (query.state.status === "error") return false;
      const st = query.state.data?.status;
      if (st === "completed" || st === "failed") return false;
      return 1200;
    },
  });
}

export function useSimilarFrames(threshold = 0.9) {
  return useQuery({
    queryKey: ["photos", "similar", threshold],
    queryFn: ({ signal }) =>
      fetchSimilarFrames({ threshold }, apiClient, signal),
    placeholderData: keepPreviousData,
  });
}

export function useAIStatus({ forcePoll = false } = {}) {
  return useQuery({
    queryKey: ["gallery", "ai-status"],
    queryFn: () => fetchAIStatus(),
    refetchInterval: (query) => {
      if (forcePoll) return 2000;
      const data = query.state.data;
      if (!data) return false;
      const active =
        (data.pending || 0) + (data.processing || 0) + (data.media_pending || 0);
      return active > 0 ? 2500 : false;
    },
  });
}

export function useLibraryScanStatus() {
  return useQuery({
    queryKey: ["gallery", "library-status"],
    queryFn: () => fetchLibraryScanStatus(),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "scanning" || status === "queued" ? 2000 : 15000;
    },
  });
}

export function useTriggerLibraryScan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => triggerLibraryScan(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gallery", "library-status"] });
      queryClient.invalidateQueries({ queryKey: ["gallery", "ai-status"] });
    },
  });
}

export function useFilterOptions() {
  return useQuery({
    queryKey: ["gallery", "filter-options"],
    queryFn: () => fetchFilterOptions(),
    staleTime: 60000,
  });
}
