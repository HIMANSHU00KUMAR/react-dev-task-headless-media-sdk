import React from 'react';
import { useGrid } from 'media-ui-react';
import { Photo, Video } from 'media-core';

interface GridProps {
  items: (Photo | Video)[];
  loading: boolean;
  error: Error | null;
  hasMore: boolean;
  onLoadMore: () => void;
  onItemClick: (item: Photo | Video, index: number) => void;
}

export const Grid: React.FC<GridProps> = ({
  items,
  loading,
  error,
  hasMore,
  onLoadMore,
  onItemClick
}) => {
  const { containerRef, getGridProps, getItemProps, getLoadMoreProps } = useGrid({
    loading,
    hasMore,
    onLoadMore,
    infiniteScroll: true
  });

  return (
    <div className="grid-container" ref={containerRef}>
      {items.length > 0 && (
        <div {...getGridProps()} className="media-grid">
          {items.map((item, index) => {
            const isVideo = 'video_files' in item;
            const title = isVideo
              ? `Video by ${(item as Video).user.name}`
              : (item as Photo).photographer;
            const imageUrl = isVideo
              ? (item as Video).image
              : (item as Photo).src.large2x || (item as Photo).src.large;
            const aspectClass =
              item.width > item.height ? 'landscape' : item.width < item.height ? 'portrait' : 'square';

            return (
              <div
                key={`${item.id}-${index}`}
                {...getItemProps({
                  index,
                  onClick: () => onItemClick(item, index)
                })}
                className={`grid-card ${aspectClass}`}
              >
                <img src={imageUrl} alt={isVideo ? 'Video Thumbnail' : (item as Photo).alt} loading="lazy" />
                <div className="card-overlay">
                  <span className="card-badge">{isVideo ? 'Reel' : 'Photo'}</span>
                  <p className="card-author">{title}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {loading && (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Discovering media assets...</p>
        </div>
      )}

      {error && (
        <div className="error-card">
          <h4>Fetch Failure</h4>
          <p>{error.message}</p>
          <button className="btn btn-primary" onClick={onLoadMore}>
            Retry Request
          </button>
        </div>
      )}

      {!loading && hasMore && items.length > 0 && (
        <div className="load-more-wrapper">
          <button {...getLoadMoreProps()} className="btn btn-secondary">
            Load More Content
          </button>
        </div>
      )}

      {!loading && !hasMore && items.length > 0 && (
        <p className="no-more-results">You have reached the end of the collection.</p>
      )}

      {!loading && items.length === 0 && !error && (
        <div className="empty-state">
          <div className="empty-icon">📂</div>
          <h3>No Media Found</h3>
          <p>Try searching for a different keyword or enter a valid Pexels API Key.</p>
        </div>
      )}
    </div>
  );
};
