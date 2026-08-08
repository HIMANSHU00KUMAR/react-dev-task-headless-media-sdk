import React, { useEffect } from 'react';
import { useLightbox } from 'media-ui-react';
import { Photo, Video, MediaSDK } from 'media-core';

interface LightboxProps {
  isOpen: boolean;
  onClose: () => void;
  items: (Photo | Video)[];
  initialIndex: number;
  sdk: MediaSDK;
}

export const Lightbox: React.FC<LightboxProps> = ({
  isOpen,
  onClose,
  items,
  initialIndex,
  sdk
}) => {
  const {
    currentIndex,
    activeItem,
    getOverlayProps,
    getContentProps,
    getCloseButtonProps,
    getNextButtonProps,
    getPrevButtonProps
  } = useLightbox<Photo | Video>({
    isOpen,
    onClose,
    items,
    initialIndex
  });

  // Track the view event when activeItem changes inside the lightbox
  useEffect(() => {
    if (isOpen && activeItem) {
      const isVideo = 'video_files' in activeItem;
      sdk.trackView(isVideo ? 'video' : 'photo', activeItem.id, activeItem);
    }
  }, [isOpen, activeItem, sdk]);

  if (!isOpen || !activeItem) return null;

  const isVideo = 'video_files' in activeItem;
  const photo = activeItem as Photo;
  const video = activeItem as Video;

  const handleDownload = () => {
    const downloadUrl = isVideo
      ? video.video_files[0]?.link
      : photo.src.original;
    if (downloadUrl) {
      sdk.downloadMedia(isVideo ? 'video' : 'photo', activeItem.id, downloadUrl);
    }
  };

  return (
    <div {...getOverlayProps()} className="lightbox-overlay">
      <div {...getContentProps()} className="lightbox-content">
        {/* Top bar controls */}
        <div className="lightbox-header">
          <div className="lightbox-meta">
            <span className="lightbox-badge">{isVideo ? 'Video' : 'Photo'}</span>
            <span className="lightbox-author">
              Created by {isVideo ? video.user.name : photo.photographer}
            </span>
          </div>
          <div className="lightbox-actions">
            <button className="btn-icon" onClick={handleDownload} title="Download Media">
              📥
            </button>
            <button {...getCloseButtonProps()} className="btn-icon close-btn" title="Close Lightbox">
              ✕
            </button>
          </div>
        </div>

        {/* Media stage */}
        <div className="lightbox-stage">
          <button {...getPrevButtonProps()} className="nav-btn prev-btn">
            ‹
          </button>

          <div className="media-wrapper">
            {isVideo ? (
              <video
                key={video.id}
                src={video.video_files[0]?.link}
                controls
                autoPlay
                playsInline
                className="lightbox-media"
                poster={video.image}
              />
            ) : (
              <img
                src={photo.src.large2x || photo.src.original}
                alt={photo.alt}
                className="lightbox-media"
              />
            )}
          </div>

          <button {...getNextButtonProps()} className="nav-btn next-btn">
            ›
          </button>
        </div>

        {/* Footer info */}
        <div className="lightbox-footer">
          <p className="lightbox-title">
            {isVideo ? `Vertical Stock Footage (${video.duration}s)` : photo.alt || 'No Description'}
          </p>
          <span className="lightbox-counter">
            {currentIndex + 1} of {items.length}
          </span>
        </div>
      </div>
    </div>
  );
};
