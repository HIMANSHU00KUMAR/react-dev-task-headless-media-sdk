import React, { useEffect } from 'react';
import { useReelSwiper } from 'media-ui-react';
import { Video, MediaSDK } from 'media-core';

interface ReelSwiperProps {
  items: Video[];
  sdk: MediaSDK;
  onClose: () => void;
}

export const ReelSwiper: React.FC<ReelSwiperProps> = ({ items, sdk, onClose }) => {
  const {
    activeIndex,
    getContainerProps,
    getSlideProps,
    getVideoProps
  } = useReelSwiper({
    itemsCount: items.length,
    initialIndex: 0
  });

  // Track the view event when activeIndex changes in the Swiper
  useEffect(() => {
    const activeItem = items[activeIndex];
    if (activeItem) {
      sdk.trackView('video', activeItem.id, activeItem);
    }
  }, [activeIndex, items, sdk]);

  const handleDownload = (video: Video) => {
    const downloadUrl = video.video_files[0]?.link;
    if (downloadUrl) {
      sdk.downloadMedia('video', video.id, downloadUrl);
    }
  };

  return (
    <div className="reels-modal-overlay">
      <div className="reels-header">
        <button className="reels-back-btn" onClick={onClose}>
          ← Back to Grid
        </button>
        <span className="reels-title">Reels Feed</span>
      </div>

      <div {...getContainerProps()} className="reels-scroller">
        {items.map((video, index) => {
          const isActive = index === activeIndex;
          const bestFile = video.video_files.find((f) => f.quality === 'hd') || video.video_files[0];

          return (
            <div key={video.id} {...getSlideProps(index)} className="reel-slide">
              {/* HTML5 video element bound to the swiper */}
              <video
                {...getVideoProps(index, isActive)}
                src={bestFile?.link}
                poster={video.image}
                className="reel-video"
              />

              {/* Headless video overlay controls */}
              <div className="reel-overlay-content">
                <div className="reel-sidebar">
                  <button className="sidebar-action" title="Simulate Like">
                    ❤️
                    <span>Like</span>
                  </button>
                  <button className="sidebar-action" onClick={() => handleDownload(video)} title="Download Reel">
                    📥
                    <span>Save</span>
                  </button>
                </div>

                <div className="reel-details">
                  <div className="creator-profile">
                    <div className="creator-avatar">
                      {video.user.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="creator-name">{video.user.name}</span>
                  </div>
                  <p className="reel-desc">
                    Dynamic vertical stock footage. Aspect ratio: {video.width}x{video.height}. Duration:{' '}
                    {video.duration}s.
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
