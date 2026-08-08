import { useEffect, useRef, useState, useCallback, RefObject } from 'react';

export interface UseLightboxOptions<T> {
  isOpen: boolean;
  onClose: () => void;
  items: T[];
  initialIndex?: number;
}

export interface UseLightboxResult<T> {
  currentIndex: number;
  activeItem: T | undefined;
  goToNext: () => void;
  goToPrev: () => void;
  setIndex: (index: number) => void;
  dialogRef: RefObject<HTMLDivElement>;
  getOverlayProps: () => React.ComponentPropsWithoutRef<'div'>;
  getContentProps: () => React.ComponentPropsWithoutRef<'div'>;
  getCloseButtonProps: () => React.ComponentPropsWithoutRef<'button'>;
  getNextButtonProps: () => React.ComponentPropsWithoutRef<'button'>;
  getPrevButtonProps: () => React.ComponentPropsWithoutRef<'button'>;
}

export function useLightbox<T>({
  isOpen,
  onClose,
  items,
  initialIndex = 0
}: UseLightboxOptions<T>): UseLightboxResult<T> {
  const [currentIndex, setCurrentIndex] = useState<number>(initialIndex);
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerElementRef = useRef<HTMLElement | null>(null);

  // Sync index with initialIndex when lightbox opens
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(initialIndex);
      // Remember where focus was before opening
      triggerElementRef.current = document.activeElement as HTMLElement;
    }
  }, [isOpen, initialIndex]);

  const goToNext = useCallback(() => {
    if (items.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % items.length);
  }, [items.length]);

  const goToPrev = useCallback(() => {
    if (items.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + items.length) % items.length);
  }, [items.length]);

  const setIndex = useCallback((index: number) => {
    setCurrentIndex(index);
  }, []);

  // Keyboard navigation & Focus Trap
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Navigation
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToPrev();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }

      // 2. Focus Trap
      if (e.key === 'Tab') {
        if (!dialogRef.current) return;

        const focusableSelectors =
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(focusableSelectors)
        );

        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }

        const firstEl = focusables[0];
        const lastEl = focusables[focusables.length - 1];

        if (e.shiftKey) {
          // Wrap backwards
          if (document.activeElement === firstEl) {
            lastEl.focus();
            e.preventDefault();
          }
        } else {
          // Wrap forwards
          if (document.activeElement === lastEl) {
            firstEl.focus();
            e.preventDefault();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    // Focus first focusable element inside the dialog on open
    const focusTimer = setTimeout(() => {
      if (dialogRef.current) {
        const focusableSelectors =
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
        const firstFocusable = dialogRef.current.querySelector<HTMLElement>(focusableSelectors);
        if (firstFocusable) {
          firstFocusable.focus();
        } else {
          dialogRef.current.focus();
        }
      }
    }, 50);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(focusTimer);

      // Return focus to triggering element on close
      if (triggerElementRef.current) {
        triggerElementRef.current.focus();
      }
    };
  }, [isOpen, goToNext, goToPrev, onClose]);

  const activeItem = items[currentIndex];

  const getOverlayProps = useCallback(
    (): React.ComponentPropsWithoutRef<'div'> => ({
      onClick: (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      },
      'aria-hidden': !isOpen
    }),
    [isOpen, onClose]
  );

  const getContentProps = useCallback(
    (): React.ComponentPropsWithRef<'div'> => ({
      ref: dialogRef,
      role: 'dialog',
      'aria-modal': true,
      tabIndex: -1
    }),
    []
  );

  const getCloseButtonProps = useCallback(
    (): React.ComponentPropsWithoutRef<'button'> => ({
      type: 'button',
      onClick: (e: React.MouseEvent) => {
        e.stopPropagation();
        onClose();
      },
      'aria-label': 'Close details'
    }),
    [onClose]
  );

  const getNextButtonProps = useCallback(
    (): React.ComponentPropsWithoutRef<'button'> => ({
      type: 'button',
      onClick: (e: React.MouseEvent) => {
        e.stopPropagation();
        goToNext();
      },
      'aria-label': 'Next item',
      disabled: items.length <= 1
    }),
    [goToNext, items.length]
  );

  const getPrevButtonProps = useCallback(
    (): React.ComponentPropsWithoutRef<'button'> => ({
      type: 'button',
      onClick: (e: React.MouseEvent) => {
        e.stopPropagation();
        goToPrev();
      },
      'aria-label': 'Previous item',
      disabled: items.length <= 1
    }),
    [goToPrev, items.length]
  );

  return {
    currentIndex,
    activeItem,
    goToNext,
    goToPrev,
    setIndex,
    dialogRef,
    getOverlayProps,
    getContentProps,
    getCloseButtonProps,
    getNextButtonProps,
    getPrevButtonProps
  };
}
