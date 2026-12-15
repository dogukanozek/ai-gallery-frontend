import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createAlbum,
  deleteAlbum,
  fetchAlbums,
  updateAlbum,
  updateAlbumPhotos,
} from "../api/albums";

export function useAlbums() {
  return useInfiniteQuery({
    queryKey: ["albums"],
    queryFn: ({ pageParam }) => fetchAlbums({ cursor: pageParam || null }),
    initialPageParam: null,
    getNextPageParam: (lastPage) => lastPage.nextCursor || undefined,
  });
}

export function useCreateAlbum() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => createAlbum(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["albums"] });
    },
  });
}

export function useUpdateAlbum() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ albumId, payload }) => updateAlbum(albumId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["albums"] });
    },
  });
}

export function useDeleteAlbum() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (albumId) => deleteAlbum(albumId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["albums"] });
    },
  });
}

export function useUpdateAlbumPhotos() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ albumId, photoIds, action }) =>
      updateAlbumPhotos(albumId, photoIds, action),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["albums"] });
      queryClient.invalidateQueries({ queryKey: ["photos"] });
    },
  });
}
