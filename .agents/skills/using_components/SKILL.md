---
name: media-sdk-using-components
description: Teach AI tools how to map headless UI prop-getters, bind focus trap modals, configure snap layouts, and trigger video autoplays using the media-ui-react component library.
---

# Skill: Using Components with Headless Media UI Library (`media-ui-react`)

This skill teaches AI coding assistants how to bind structural prop-getters and accessibility states exposed by the `media-ui-react` headless library.

---

## 1. Grid Hook (`useGrid`)

The `useGrid` hook provides layout bindings and automatically triggers callback thresholds during scrolls.

### Contract
```typescript
interface UseGridOptions {
  loading: boolean;
  hasMore: boolean;
  onLoadMore: () => void | Promise<void>;
  infiniteScroll?: boolean;
}
```

### Binding Layout Elements
- Spread `getGridProps()` onto the grid parent wrapper.
- Spread `getItemProps({ index, onClick })` onto each card element.
- Bind `containerRef` to the scrollable container.

```tsx
import { useGrid } from 'media-ui-react';

export function MediaGrid({ items, loading, hasMore, onLoadMore, onItemClick }) {
  const { containerRef, getGridProps, getItemProps } = useGrid({
    loading,
    hasMore,
    onLoadMore
  });

  return (
    <div ref={containerRef} style={{ overflowY: 'auto', height: '500px' }}>
      <div {...getGridProps()} className="my-grid">
        {items.map((item, idx) => (
          <div 
            key={item.id} 
            {...getItemProps({ index: idx, onClick: () => onItemClick(item, idx) })}
            className="my-card"
          >
            <img src={item.src?.medium} alt="Media thumbnail" />
          </div>
        ))}
      </div>
    </div>
  );
}
```

---

## 2. Lightbox Hook (`useLightbox`)

The `useLightbox` hook manages overlay layers, handles Escape/Arrow key presses, and traps focus inside the dialog for Accessibility.

### Binding Attributes
- Spread `getOverlayProps()` on the outermost modal layer.
- Spread `getContentProps()` on the inner modal dialog card.
- Apply `getCloseButtonProps()`, `getPrevButtonProps()`, and `getNextButtonProps()` to control buttons.

```tsx
import { useLightbox } from 'media-ui-react';

export function Lightbox({ isOpen, onClose, items, initialIndex }) {
  const {
    activeItem,
    getOverlayProps,
    getContentProps,
    getCloseButtonProps,
    getPrevButtonProps,
    getNextButtonProps
  } = useLightbox({ isOpen, onClose, items, initialIndex });

  if (!isOpen || !activeItem) return null;

  return (
    <div {...getOverlayProps()} className="modal-backdrop">
      <div {...getContentProps()} className="modal-body">
        <button {...getCloseButtonProps()}>Close</button>
        <button {...getPrevButtonProps()}>Prev</button>
        
        <img src={activeItem.src?.large} alt={activeItem.alt} />
        
        <button {...getNextButtonProps()}>Next</button>
      </div>
    </div>
  );
}
```

---

## 3. Reels Swiper Hook (`useReelSwiper`)

The `useReelSwiper` hook utilizes `IntersectionObserver` to track active view indices during vertical snap scrolling. It automatically restarts the active HTML5 `<video>` element while pausing off-screen tracks.

### Layout Instructions
- The scroll container must be styled with `overflow-y: scroll; scroll-snap-type: y mandatory;`.
- Individual slide cards must be styled with `scroll-snap-align: start;`.

### Binding Attributes
- Spread `getContainerProps()` on the scroll container.
- Spread `getSlideProps(index)` on slide items.
- Spread `getVideoProps(index, isActive)` on slide `<video>` tags.

```tsx
import { useReelSwiper } from 'media-ui-react';

export function ReelsFeed({ items }) {
  const { activeIndex, getContainerProps, getSlideProps, getVideoProps } = useReelSwiper({
    itemsCount: items.length
  });

  return (
    <div {...getContainerProps()} className="reels-scroller">
      {items.map((video, idx) => {
        const isActive = idx === activeIndex;
        
        return (
          <div key={video.id} {...getSlideProps(idx)} className="reel-slide">
            <video 
              {...getVideoProps(idx, isActive)} 
              src={video.video_files[0]?.link} 
              className="reel-video-element"
            />
          </div>
        );
      })}
    </div>
  );
}
```
