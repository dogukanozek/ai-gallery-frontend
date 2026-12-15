import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  bulkDeletePhotos,
  bulkFavoritePhotos,
  fetchPhotos,
  fetchSimilarFrames,
  reprocessPhotos,
  semanticSearchPhotos,
  togglePhotoFavorite,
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
