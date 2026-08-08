import { SDKEventEmitter } from './events';
import {
  Photo,
  Video,
  PhotoSearchResult,
  VideoSearchResult,
  MediaSDKConfig
} from './types';

export class SDKError extends Error {
  public code: 'MISSING_API_KEY' | 'API_ERROR' | 'NETWORK_ERROR' | 'INVALID_RESPONSE';
  public details?: any;

  constructor(
    code: 'MISSING_API_KEY' | 'API_ERROR' | 'NETWORK_ERROR' | 'INVALID_RESPONSE',
    message: string,
    details?: any
  ) {
    super(message);
    this.name = 'SDKError';
    this.code = code;
    this.details = details;
  }
}

interface CacheEntry<T> {
  data: T;
  expiry: number;
}

export class MediaSDK {
  private apiKey: string;
  private cacheTtlMs: number;
  private cache = new Map<string, CacheEntry<any>>();
  private pendingRequests = new Map<string, Promise<any>>();
  public readonly events = new SDKEventEmitter();

  constructor(config: MediaSDKConfig = {}) {
    this.apiKey = config.apiKey || '';
    this.cacheTtlMs = config.cacheTtlMs !== undefined ? config.cacheTtlMs : 300000; // 5 mins default

    // Register a default listener that logs events to console
    this.events.subscribe('view', (payload) => {
      console.log(`[MediaSDK] view activity tracked:`, payload);
    });

    this.events.subscribe('download', (payload) => {
      console.log(`[MediaSDK] download activity tracked:`, payload);
    });
  }

  /**
   * Set or update the Pexels API authorization key.
   */
  public setApiKey(key: string): void {
    this.apiKey = key.trim();
  }

  /**
   * Check if the API key is configured.
   */
  public hasApiKey(): boolean {
    return this.apiKey.length > 0;
  }

  /**
   * Make a fetch request to the Pexels API. Handles caching, de-duplication, and errors.
   */
  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    if (!this.apiKey) {
      throw new SDKError(
        'MISSING_API_KEY',
        'Pexels API Key is missing. Please set it using setApiKey() or pass it in config.'
      );
    }

    const url = `https://api.pexels.com/v1${path}`;
    const cacheKey = `${path}_${JSON.stringify(options)}`;

    // 1. Check Cache
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiry > Date.now()) {
      return cached.data as T;
    }

    // 2. Check Pending Requests (De-duplication)
    const pending = this.pendingRequests.get(cacheKey);
    if (pending) {
      return pending as Promise<T>;
    }

    // 3. Make the API Call
    const requestPromise = (async () => {
      try {
        const response = await fetch(url, {
          ...options,
          headers: {
            ...options.headers,
            Authorization: this.apiKey
          }
        });

        if (!response.ok) {
          if (response.status === 401) {
            throw new SDKError(
              'API_ERROR',
              'Unauthorized. The API key supplied is invalid.',
              { status: 401 }
            );
          }
          if (response.status === 429) {
            throw new SDKError(
              'API_ERROR',
              'Rate limit exceeded. Too many requests to Pexels API.',
              { status: 429 }
            );
          }
          const text = await response.text();
          throw new SDKError(
            'API_ERROR',
            `Pexels API responded with status ${response.status}: ${text}`,
            { status: response.status }
          );
        }

        const data = await response.json();

        // 4. Update Cache
        if (this.cacheTtlMs > 0) {
          this.cache.set(cacheKey, {
            data,
            expiry: Date.now() + this.cacheTtlMs
          });
        }

        return data as T;
      } catch (err: any) {
        if (err instanceof SDKError) {
          throw err;
        }
        throw new SDKError('NETWORK_ERROR', `Network request failed: ${err.message}`, err);
      } finally {
        // Clean up pending requests tracker
        this.pendingRequests.delete(cacheKey);
      }
    })();

    this.pendingRequests.set(cacheKey, requestPromise);
    return requestPromise;
  }

  /**
   * Search for photos.
   */
  public async searchPhotos(
    query: string,
    params: { page?: number; per_page?: number } = {}
  ): Promise<PhotoSearchResult> {
    const urlParams = new URLSearchParams();
    urlParams.set('query', query);
    if (params.page) urlParams.set('page', params.page.toString());
    if (params.per_page) urlParams.set('per_page', params.per_page.toString());

    return this.request<PhotoSearchResult>(`/search?${urlParams.toString()}`);
  }

  /**
   * Get curated photos.
   */
  public async getCuratedPhotos(
    params: { page?: number; per_page?: number } = {}
  ): Promise<PhotoSearchResult> {
    const urlParams = new URLSearchParams();
    if (params.page) urlParams.set('page', params.page.toString());
    if (params.per_page) urlParams.set('per_page', params.per_page.toString());

    return this.request<PhotoSearchResult>(`/curated?${urlParams.toString()}`);
  }

  /**
   * Search for videos.
   */
  public async searchVideos(
    query: string,
    params: { page?: number; per_page?: number } = {}
  ): Promise<VideoSearchResult> {
    const urlParams = new URLSearchParams();
    urlParams.set('query', query);
    if (params.page) urlParams.set('page', params.page.toString());
    if (params.per_page) urlParams.set('per_page', params.per_page.toString());

    return this.request<VideoSearchResult>(`/videos/search?${urlParams.toString()}`);
  }

  /**
   * Get popular videos.
   */
  public async getPopularVideos(
    params: { page?: number; per_page?: number } = {}
  ): Promise<VideoSearchResult> {
    const urlParams = new URLSearchParams();
    if (params.page) urlParams.set('page', params.page.toString());
    if (params.per_page) urlParams.set('per_page', params.per_page.toString());

    return this.request<VideoSearchResult>(`/videos/popular?${urlParams.toString()}`);
  }

  /**
   * Fetch details of a single photo.
   */
  public async getPhoto(id: number | string): Promise<Photo> {
    return this.request<Photo>(`/photos/${id}`);
  }

  /**
   * Fetch details of a single video.
   */
  public async getVideo(id: number | string): Promise<Video> {
    return this.request<Video>(`/videos/videos/${id}`);
  }

  /**
   * Track view activity in the core SDK.
   */
  public trackView(type: 'photo' | 'video', id: number, item: Photo | Video): void {
    this.events.emit('view', { type, id, item });
  }

  /**
   * Track download activity in the core SDK.
   */
  public trackDownload(type: 'photo' | 'video', id: number, url: string): void {
    this.events.emit('download', { type, id, url });
  }

  public async downloadMedia(type: 'photo' | 'video', id: number, url: string): Promise<void> {
    this.trackDownload(type, id, url);
    
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      try {
        const response = await fetch(url, { mode: 'cors' });
        const blob = await response.blob();
        const blobUrl = window.URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = blobUrl;
        
        // Derive file extension from Content-Type or fall back
        const extension = blob.type.split('/')[1] || (type === 'video' ? 'mp4' : 'jpg');
        a.download = `${type}-${id}.${extension}`;
        
        document.body.appendChild(a);
        a.click();

        document.body.removeChild(a);
        window.URL.revokeObjectURL(blobUrl);
        return;
      } catch (err) {
        console.warn('[MediaSDK] CORS block or download error, falling back to open in tab:', err);
      }
    }

    // Fallback tab navigation
    if (typeof window !== 'undefined' && window.open) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }

  /**
   * Clear the search/details cache.
   */
  public clearCache(): void {
    this.cache.clear();
  }
}
