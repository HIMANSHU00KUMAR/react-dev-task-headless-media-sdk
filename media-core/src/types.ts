export interface Photo {
  id: number;
  width: number;
  height: number;
  url: string;
  photographer: string;
  photographer_url: string;
  photographer_id: number;
  avg_color: string;
  src: {
    original: string;
    large2x: string;
    large: string;
    medium: string;
    small: string;
    portrait: string;
    landscape: string;
    tiny: string;
  };
  liked: boolean;
  alt: string;
}

export interface VideoFile {
  id: number;
  quality: 'hd' | 'sd';
  file_type: string;
  width: number | null;
  height: number | null;
  fps: number | null;
  link: string;
}

export interface VideoPicture {
  id: number;
  picture: string;
  nr: number;
}

export interface Video {
  id: number;
  width: number;
  height: number;
  url: string;
  image: string;
  duration: number;
  user: {
    id: number;
    name: string;
    url: string;
  };
  video_files: VideoFile[];
  video_pictures: VideoPicture[];
}

export interface PhotoSearchResult {
  page: number;
  per_page: number;
  total_results: number;
  next_page?: string;
  prev_page?: string;
  photos: Photo[];
}

export interface VideoSearchResult {
  page: number;
  per_page: number;
  total_results: number;
  next_page?: string;
  prev_page?: string;
  videos: Video[];
}

export interface MediaSDKConfig {
  apiKey?: string;
  cacheTtlMs?: number; // Cache duration, defaults to 5 minutes (300000 ms)
}

export interface SDKEventMap {
  view: {
    type: 'photo' | 'video';
    id: number;
    item: Photo | Video;
  };
  download: {
    type: 'photo' | 'video';
    id: number;
    url: string;
  };
  error: {
    message: string;
    error: any;
  };
}

export type SDKEventCallback<T> = (payload: T) => void;
