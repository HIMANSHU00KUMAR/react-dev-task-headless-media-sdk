import { useEffect, useRef, useCallback, RefObject } from 'react';

export interface UseGridOptions {
  loading: boolean;
  hasMore: boolean;
  onLoadMore: () => void | Promise<void>;
  infiniteScroll?: boolean;
  scrollThreshold?: number; // Distance in px from bottom to trigger loading, default 300
}

export interface UseGridResult {
  containerRef: RefObject<HTMLDivElement>;
  getGridProps: () => React.ComponentPropsWithoutRef<'div'>;
  getItemProps: (options: {
    index: number;
    onClick?: (e: React.MouseEvent) => void;
  }) => React.ComponentPropsWithoutRef<'div'>;
  getLoadMoreProps: () => React.ComponentPropsWithoutRef<'button'>;
}

export function useGrid({
  loading,
  hasMore,
  onLoadMore,
  infiniteScroll = true,
  scrollThreshold = 300
}: UseGridOptions): UseGridResult {
  const containerRef = useRef<HTMLDivElement>(null);
  const onLoadMoreRef = useRef(onLoadMore);

  useEffect(() => {
    onLoadMoreRef.current = onLoadMore;
  }, [onLoadMore]);

  // Infinite Scroll Trigger
  useEffect(() => {
    if (!infiniteScroll || !hasMore) return;

    const handleScroll = () => {
      if (loading) return;

      let isNearBottom = false;

      if (containerRef.current) {
        const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
        isNearBottom = scrollHeight - scrollTop - clientHeight < scrollThreshold;
      } else {
        // Fallback to window scroll
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const scrollHeight = document.documentElement.scrollHeight;
        const clientHeight = window.innerHeight;
        isNearBottom = scrollHeight - scrollTop - clientHeight < scrollThreshold;
      }

      if (isNearBottom) {
        onLoadMoreRef.current();
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    const localContainer = containerRef.current;
    if (localContainer) {
      localContainer.addEventListener('scroll', handleScroll, { passive: true });
    }

    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (localContainer) {
        localContainer.removeEventListener('scroll', handleScroll);
      }
    };
  }, [infiniteScroll, hasMore, loading, scrollThreshold]);

  const getGridProps = useCallback(
    (): React.ComponentPropsWithoutRef<'div'> => ({
      role: 'grid',
      'aria-busy': loading,
      'aria-colcount': 3 // Multi-column layout default indicator
    }),
    [loading]
  );

  const getItemProps = useCallback(
    ({
      index,
      onClick
    }: {
      index: number;
      onClick?: (e: React.MouseEvent) => void;
    }): React.ComponentPropsWithoutRef<'div'> => ({
      role: 'gridcell',
      tabIndex: 0,
      'aria-rowindex': Math.floor(index / 3) + 1,
      'aria-colindex': (index % 3) + 1,
      onClick,
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (onClick) {
            const simulatedEvent = {
              ...e,
              preventDefault: () => {},
              stopPropagation: () => {}
            } as unknown as React.MouseEvent;
            onClick(simulatedEvent);
          }
        }
      }
    }),
    []
  );

  const getLoadMoreProps = useCallback(
    (): React.ComponentPropsWithoutRef<'button'> => ({
      type: 'button',
      disabled: loading || !hasMore,
      onClick: (e: React.MouseEvent) => {
        e.preventDefault();
        if (!loading && hasMore) {
          onLoadMoreRef.current();
        }
      },
      'aria-live': 'polite'
    }),
    [loading, hasMore]
  );

  return {
    containerRef,
    getGridProps,
    getItemProps,
    getLoadMoreProps
  };
}
