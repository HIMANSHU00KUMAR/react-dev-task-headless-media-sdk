import { useEffect, useRef, useState, useCallback, RefObject } from 'react';

export interface UseReelSwiperOptions {
  itemsCount: number;
  initialIndex?: number;
  onActiveItemChange?: (index: number) => void;
}

export interface UseReelSwiperResult {
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  containerRef: RefObject<HTMLDivElement>;
  getContainerProps: () => React.ComponentPropsWithRef<'div'>;
  getSlideProps: (index: number) => React.ComponentPropsWithRef<'div'>;
  getVideoProps: (
    index: number,
    isActive: boolean
  ) => React.ComponentPropsWithRef<'video'>;
}

export function useReelSwiper({
  itemsCount,
  initialIndex = 0,
  onActiveItemChange
}: UseReelSwiperOptions): UseReelSwiperResult {
  const [activeIndex, setActiveIndexState] = useState<number>(initialIndex);
  const containerRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const videoRefs = useRef<Map<number, HTMLVideoElement>>(new Map());
  const onActiveItemChangeRef = useRef(onActiveItemChange);

  useEffect(() => {
    onActiveItemChangeRef.current = onActiveItemChange;
  }, [onActiveItemChange]);

  const setActiveIndex = useCallback((index: number) => {
    setActiveIndexState(index);
    if (onActiveItemChangeRef.current) {
      onActiveItemChangeRef.current(index);
    }
  }, []);

  // IntersectionObserver to detect which slide is active
  useEffect(() => {
    const container = containerRef.current;
    if (!container || itemsCount === 0) return;

    const observerOptions = {
      root: container,
      rootMargin: '0px',
      threshold: 0.6 // Slide is active if 60% is in viewport
    };

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const indexAttr = entry.target.getAttribute('data-index');
          if (indexAttr !== null) {
            const index = parseInt(indexAttr, 10);
            setActiveIndex(index);
          }
        }
      }
    }, observerOptions);

    // Observe all slide elements
    slideRefs.current.forEach((slideEl) => {
      if (slideEl) observer.observe(slideEl);
    });

    return () => {
      observer.disconnect();
    };
  }, [itemsCount, setActiveIndex]);

  // Handle Autoplay and Pause of videos depending on active status
  useEffect(() => {
    videoRefs.current.forEach((videoEl, index) => {
      if (!videoEl) return;

      if (index === activeIndex) {
        videoEl.currentTime = 0; // Restart video
        const playPromise = videoEl.play();
        if (playPromise !== undefined) {
          playPromise.catch((err) => {
            // Autoplay blocked logs (standard browser security feature)
            console.log('[ReelSwiper] Autoplay block handled:', err.message);
          });
        }
      } else {
        videoEl.pause();
      }
    });
  }, [activeIndex]);

  const getContainerProps = useCallback(
    (): React.ComponentPropsWithRef<'div'> => ({
      ref: containerRef,
      style: {
        display: 'flex',
        flexDirection: 'column',
        overflowY: 'auto',
        scrollSnapType: 'y mandatory',
        height: '100%',
        width: '100%'
      }
    }),
    []
  );

  const getSlideProps = useCallback(
    (index: number): React.ComponentPropsWithRef<'div'> => ({
      ref: (el: HTMLDivElement | null) => {
        if (el) {
          slideRefs.current.set(index, el);
        } else {
          slideRefs.current.delete(index);
        }
      },
      'data-index': index,
      style: {
        scrollSnapAlign: 'start',
        scrollSnapStop: 'always',
        flexShrink: 0,
        height: '100%',
        width: '100%',
        position: 'relative'
      }
    } as any),
    []
  );

  const getVideoProps = useCallback(
    (index: number, _isActive: boolean): React.ComponentPropsWithRef<'video'> => ({
      ref: (el: HTMLVideoElement | null) => {
        if (el) {
          videoRefs.current.set(index, el);
        } else {
          videoRefs.current.delete(index);
        }
      },
      loop: true,
      muted: true,
      playsInline: true,
      'aria-label': `Reel video player ${index + 1}`
    }),
    []
  );

  return {
    activeIndex,
    setActiveIndex,
    containerRef,
    getContainerProps,
    getSlideProps,
    getVideoProps
  };
}
