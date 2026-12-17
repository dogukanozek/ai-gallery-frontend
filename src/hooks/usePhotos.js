import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  bulkDeletePhotos,
  bulkFavoritePhotos,
  fetchAIStatus,
  fetchFilterOptions,
  fetchLibraryScanStatus,
  fetchPhotos,
  fetchSimilarFrames,
  reprocessPhotos,
  semanticSearchPhotos,
  togglePhotoFavorite,
  triggerLibraryScan,
} from "../api/photos";

export function useInfinitePhotos(filters = {}) {
  return useInfiniteQuery({
    queryKey: ["photos", filters],
    queryFn: ({ pageParam }) =>
      fetchPhotos({ ...filters, cursor: pageParam || null }),
    initialPageParam: null,
    getNextPageParam: (lastPage) => lastPage.nextCursor || undefined,
  });
}

export function useTogglePhotoFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ photoId, isFavorite }) =>
      togglePhotoFavorite(photoId, isFavorite),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["photos"] });
    },
  });
}

export function useBulkFavoritePhotos() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ photoIds, isFavorite }) =>
      bulkFavoritePhotos(photoIds, isFavorite),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["photos"] });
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


export function useSemanticSearch(query, enabled = true) {
  const trimmed = (query || "").trim();
  return useQuery({
    queryKey: ["photos", "semantic", trimmed],
    queryFn: () => semanticSearchPhotos({ query: trimmed }),
    enabled: Boolean(enabled && trimmed.length >= 2),
  });
}

export function useSimilarFrames(threshold = 0.9) {
  return useQuery({
    queryKey: ["photos", "similar", threshold],
    queryFn: () => fetchSimilarFrames({ threshold }),
  });
}


export function useAIStatus() {
  return useQuery({
    queryKey: ["gallery", "ai-status"],
    queryFn: () => fetchAIStatus(),
    refetchInterval: (query) => {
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
      return status === "scanning" ? 2000 : 15000;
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
      queryClient.invalidateQueries({ queryKey: ["photos"] });
      queryClient.invalidateQueries({ queryKey: ["gallery", "filter-options"] });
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
