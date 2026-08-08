import { useEffect, useState, useCallback, useRef } from 'react';
import { useMediaContext } from './provider';
import { Photo, Video, MediaSDK, SDKEventMap } from 'media-core';

export const useMediaSDK = (): MediaSDK => {
  const { sdk } = useMediaContext();
  return sdk;
};

export interface UseMediaListOptions {
  query?: string;
  type: 'photo' | 'video';
  perPage?: number;
  enabled?: boolean;
}

export interface UseMediaListResult<T> {
  items: T[];
  loading: boolean;
  error: Error | null;
  hasMore: boolean;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
}

/**
 * Hook to fetch paginated media (either search query or curated/popular feed).
 */
function usePaginatedMedia<T extends Photo | Video>(
  fetchFn: (page: number) => Promise<{ items: T[]; totalResults: number }>,
  dependencies: any[]
): UseMediaListResult<T> {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(true);

  const isInitialMount = useRef(true);
  const activeRequest = useRef<number>(0);

  const fetchPage = useCallback(
    async (pageToFetch: number, isRefresh = false) => {
      const requestId = ++activeRequest.current;
      setLoading(true);
      setError(null);

      try {
        console.log('[usePaginatedMedia] calling fetchFn with page:', pageToFetch, 'isRefresh:', isRefresh);
        const { items: newItems, totalResults } = await fetchFn(pageToFetch);
        console.log('[usePaginatedMedia] fetchFn returned:', newItems.length, 'items. Total:', totalResults);

        if (requestId !== activeRequest.current) {
          console.log('[usePaginatedMedia] ignoring stale request:', requestId, 'current active:', activeRequest.current);
          return;
        }

        setItems((prev) => (isRefresh ? newItems : [...prev, ...newItems]));
        setPage(pageToFetch);

        // Check if there are more results
        const totalFetched = (isRefresh ? 0 : items.length) + newItems.length;
        setHasMore(newItems.length > 0 && totalFetched < totalResults);
      } catch (err: any) {
        console.error('[usePaginatedMedia] fetch error:', err);
        if (requestId === activeRequest.current) {
          setError(err instanceof Error ? err : new Error(String(err)));
        }
      } finally {
        if (requestId === activeRequest.current) {
          setLoading(false);
        }
      }
    },
    [fetchFn, items.length]
  );

  // Reset and load page 1 on dependency change
  useEffect(() => {
    console.log('[usePaginatedMedia] dependencies changed, calling fetchPage(1, true). Deps:', dependencies);
    if (isInitialMount.current) {
      isInitialMount.current = false;
    }
    fetchPage(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies);

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;
    await fetchPage(page + 1, false);
  }, [loading, hasMore, page, fetchPage]);

  const refresh = useCallback(async () => {
    await fetchPage(1, true);
  }, [fetchPage]);

  return {
    items,
    loading,
    error,
    hasMore,
    loadMore,
    refresh
  };
}

/**
 * React hook to search photos or videos with infinite scroll support.
 */
export function useMediaSearch({
  query = '',
  type,
  perPage = 15,
  enabled = true
}: UseMediaListOptions): UseMediaListResult<Photo | Video> {
  const sdk = useMediaSDK();

  const fetchFn = useCallback(
    async (page: number): Promise<{ items: (Photo | Video)[]; totalResults: number }> => {
      console.log('[useMediaSearch] fetchFn running: query =', query, 'type =', type, 'page =', page, 'enabled =', enabled, 'hasKey =', sdk.hasApiKey());
      if (!enabled || !sdk.hasApiKey()) {
        console.log('[useMediaSearch] fetchFn returning empty: either disabled or no api key');
        return { items: [], totalResults: 0 };
      }

      if (!query.trim()) {
        // Fallback to curated if query is empty
        if (type === 'photo') {
          const res = await sdk.getCuratedPhotos({ page, per_page: perPage });
          return { items: res.photos, totalResults: res.total_results };
        } else {
          const res = await sdk.getPopularVideos({ page, per_page: perPage });
          return { items: res.videos, totalResults: res.total_results };
        }
      }

      if (type === 'photo') {
        const res = await sdk.searchPhotos(query, { page, per_page: perPage });
        return { items: res.photos, totalResults: res.total_results };
      } else {
        const res = await sdk.searchVideos(query, { page, per_page: perPage });
        return { items: res.videos, totalResults: res.total_results };
      }
    },
    [sdk, query, type, perPage, enabled]
  );

  return usePaginatedMedia(fetchFn, [query, type, perPage, enabled, sdk]);
}

/**
 * React hook to fetch curated photos or popular videos.
 */
export function useCuratedMedia({
  type,
  perPage = 15,
  enabled = true
}: Omit<UseMediaListOptions, 'query'>): UseMediaListResult<Photo | Video> {
  const sdk = useMediaSDK();

  const fetchFn = useCallback(
    async (page: number): Promise<{ items: (Photo | Video)[]; totalResults: number }> => {
      if (!enabled || !sdk.hasApiKey()) {
        return { items: [], totalResults: 0 };
      }

      if (type === 'photo') {
        const res = await sdk.getCuratedPhotos({ page, per_page: perPage });
        return { items: res.photos, totalResults: res.total_results };
      } else {
        const res = await sdk.getPopularVideos({ page, per_page: perPage });
        return { items: res.videos, totalResults: res.total_results };
      }
    },
    [sdk, type, perPage, enabled]
  );

  return usePaginatedMedia(fetchFn, [type, perPage, enabled, sdk]);
}

export interface UseMediaEventsOptions {
  onView?: (payload: SDKEventMap['view']) => void;
  onDownload?: (payload: SDKEventMap['download']) => void;
}

/**
 * React hook to subscribe to core SDK events inside components.
 */
export function useMediaEvents({ onView, onDownload }: UseMediaEventsOptions = {}): void {
  const sdk = useMediaSDK();

  const onViewRef = useRef(onView);
  const onDownloadRef = useRef(onDownload);

  useEffect(() => {
    onViewRef.current = onView;
    onDownloadRef.current = onDownload;
  }, [onView, onDownload]);

  useEffect(() => {
    const unsubView = sdk.events.subscribe('view', (payload) => {
      if (onViewRef.current) onViewRef.current(payload);
    });

    const unsubDownload = sdk.events.subscribe('download', (payload) => {
      if (onDownloadRef.current) onDownloadRef.current(payload);
    });

    return () => {
      unsubView();
      unsubDownload();
    };
  }, [sdk]);
}
export { useMediaContext };
