import React, { useState, useEffect } from 'react';
import {
  useMediaSearch,
  useMediaContext,
  useMediaEvents,
  useMediaSDK
} from 'media-react';
import { Grid } from './components/Grid';
import { Lightbox } from './components/Lightbox';
import { ReelSwiper } from './components/ReelSwiper';
import { Photo, Video } from 'media-core';

const App: React.FC = () => {
  const { apiKey, setApiKey, hasApiKey } = useMediaContext();
  const sdk = useMediaSDK();

  const [inputApiKey, setInputApiKey] = useState(apiKey);
  const [searchQuery, setSearchQuery] = useState('nature');
  const [searchInput, setSearchInput] = useState('nature');
  const [mediaType, setMediaType] = useState<'photo' | 'video'>('photo');
  
  // Selection states
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isReelsActive, setIsReelsActive] = useState(false);

  // Live SDK Activity Feed log
  const [eventLogs, setEventLogs] = useState<string[]>([]);

  // Keep internal state key input in sync with context
  useEffect(() => {
    setInputApiKey(apiKey);
  }, [apiKey]);

  // Subscribe to core SDK activity events using our React wrapper hook
  useMediaEvents({
    onView: (payload) => {
      const title = payload.type === 'video' 
        ? `Video by ${(payload.item as Video).user.name}` 
        : `Photo by ${(payload.item as Photo).photographer}`;
      const log = `[${new Date().toLocaleTimeString()}] 👁️ VIEW: ${payload.type} #${payload.id} (${title})`;
      setEventLogs((prev) => [log, ...prev.slice(0, 20)]);
    },
    onDownload: (payload) => {
      const log = `[${new Date().toLocaleTimeString()}] 📥 DOWNLOAD: ${payload.type} #${payload.id}`;
      setEventLogs((prev) => [log, ...prev.slice(0, 20)]);
    }
  });

  console.log('[App] Rendering with searchQuery:', searchQuery, 'mediaType:', mediaType, 'hasApiKey:', hasApiKey);

  const { items, loading, error, hasMore, loadMore } = useMediaSearch({
    query: searchQuery,
    type: mediaType,
    enabled: hasApiKey
  });

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputApiKey.trim()) {
      setApiKey(inputApiKey.trim());
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (!trimmed) {
      return;
    }
    console.log('[App] handleSearchSubmit called, setting searchQuery to:', trimmed);
    setSearchQuery(trimmed);
  };

  const handleClearApiKey = () => {
    setApiKey('');
    setInputApiKey('');
  };

  const handleCardClick = (_item: Photo | Video, index: number) => {
    setLightboxIndex(index);
  };

  // Convert generic list to typed video list for Reels Swiper
  const videoItems = mediaType === 'video' ? (items as Video[]) : [];

  return (
    <div className={`app-layout ${!hasApiKey ? 'no-sidebar' : ''}`}>
      {/* Top Navigation Header */}
      <header className="app-header">
        <div className="header-logo">
          <span className="logo-emoji">🎬</span>
          <h1>Headless Media SDK</h1>
        </div>

        {hasApiKey && (
          <form className="search-bar" onSubmit={handleSearchSubmit}>
            <input
              type="text"
              placeholder="Type something to search..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <button
              type="submit"
              className="search-submit"
              onClick={handleSearchSubmit}
              disabled={!searchInput.trim()}
              title="Search"
            >
              🔍
            </button>
          </form>
        )}

        <div className="header-actions">
          {hasApiKey ? (
            <>
              <div className="toggle-group">
                <button
                  className={`toggle-btn ${mediaType === 'photo' ? 'active' : ''}`}
                  onClick={() => {
                    setMediaType('photo');
                    setLightboxIndex(null);
                    setIsReelsActive(false);
                  }}
                >
                  📷 Photos
                </button>
                <button
                  className={`toggle-btn ${mediaType === 'video' ? 'active' : ''}`}
                  onClick={() => {
                    setMediaType('video');
                    setLightboxIndex(null);
                  }}
                >
                  🎥 Videos
                </button>
              </div>

              {mediaType === 'video' && items.length > 0 && (
                <button className="btn btn-secondary reels-mode-btn" onClick={() => setIsReelsActive(true)}>
                  🎞️ Reel Swiper
                </button>
              )}

              <button className="btn btn-logout" onClick={handleClearApiKey} title="Change API Key">
                🔑 Key Reset
              </button>
            </>
          ) : (
            <span className="badge badge-unauthorized">Locked</span>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="app-main">
        {!hasApiKey ? (
          <div className="auth-fullscreen">
            <div className="auth-card">
              <div className="auth-card-icon">🔐</div>
              <h2>Configure Pexels API Authorization</h2>
              <p>
                To browse stock photos and videos, generate a free API Key on Pexels and configure it below:
              </p>
              <form onSubmit={handleAuthSubmit}>
                <input
                  type="password"
                  placeholder="Paste Pexels API Key..."
                  value={inputApiKey}
                  onChange={(e) => setInputApiKey(e.target.value)}
                  className="auth-input"
                  required
                />
                <button type="submit" className="btn btn-primary auth-submit-btn">
                  Initialize SDK Connection
                </button>
              </form>
              <div className="auth-footer-help">
                <a href="https://www.pexels.com/api/" target="_blank" rel="noopener noreferrer">
                  Get your free API Key from Pexels →
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div className="app-content-wrapper">
            <div className="results-info">
              <h2>
                Browse: <span className="text-highlight">"{searchQuery}"</span> ({mediaType === 'photo' ? 'Photos' : 'Videos'})
              </h2>
              <p className="results-count">Showing {items.length} dynamic assets</p>
            </div>

            <Grid
              items={items}
              loading={loading}
              error={error}
              hasMore={hasMore}
              onLoadMore={loadMore}
              onItemClick={handleCardClick}
            />
          </div>
        )}
      </main>

      {/* Dynamic SDK Event Logs Panel */}
      {hasApiKey && (
        <aside className="app-sidebar-logs">
          <div className="sidebar-header">
            <h3>Live SDK Activity Feed</h3>
            <span className="logs-count">{eventLogs.length} events logged</span>
          </div>
          <div className="logs-scroller">
            {eventLogs.length > 0 ? (
              eventLogs.map((log, index) => (
                <div key={index} className="log-entry">
                  {log}
                </div>
              ))
            ) : (
              <p className="logs-empty">Activity logs from subscription will stream here in real-time...</p>
            )}
          </div>
        </aside>
      )}

      {/* Lightbox Modal (For Photos, or Video fallback grid clicks) */}
      {lightboxIndex !== null && !isReelsActive && (
        <Lightbox
          isOpen={lightboxIndex !== null}
          onClose={() => setLightboxIndex(null)}
          items={items}
          initialIndex={lightboxIndex}
          sdk={sdk}
        />
      )}

      {/* Reels Mode Overlay (Vertical Snap Video Swiper) */}
      {isReelsActive && videoItems.length > 0 && (
        <ReelSwiper items={videoItems} sdk={sdk} onClose={() => setIsReelsActive(false)} />
      )}
    </div>
  );
};

export default App;
