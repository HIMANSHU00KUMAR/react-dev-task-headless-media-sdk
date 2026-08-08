import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { MediaSDK } from 'media-core';

interface MediaContextType {
  sdk: MediaSDK;
  apiKey: string;
  setApiKey: (key: string) => void;
  hasApiKey: boolean;
}

const MediaContext = createContext<MediaContextType | null>(null);

export interface MediaProviderProps {
  apiKey?: string;
  cacheTtlMs?: number;
  children: React.ReactNode;
}

export const MediaProvider: React.FC<MediaProviderProps> = ({
  apiKey: initialApiKey = '',
  cacheTtlMs,
  children
}) => {
  const [apiKeyState, setApiKeyState] = useState<string>(initialApiKey);

  // Initialize MediaSDK instance once
  const sdk = useMemo(() => {
    return new MediaSDK({ apiKey: initialApiKey, cacheTtlMs });
  }, [cacheTtlMs]);

  const handleSetApiKey = useCallback(
    (key: string) => {
      const trimmed = key.trim();
      setApiKeyState(trimmed);
      sdk.setApiKey(trimmed);
    },
    [sdk]
  );

  // Keep SDK API Key in sync with the provider state (e.g. initial render)
  useEffect(() => {
    sdk.setApiKey(apiKeyState);
  }, [sdk, apiKeyState]);

  const value = useMemo(() => {
    return {
      sdk,
      apiKey: apiKeyState,
      setApiKey: handleSetApiKey,
      hasApiKey: apiKeyState.trim().length > 0
    };
  }, [sdk, apiKeyState, handleSetApiKey]);

  return <MediaContext.Provider value={value}>{children}</MediaContext.Provider>;
};

export const useMediaContext = (): MediaContextType => {
  const context = useContext(MediaContext);
  if (!context) {
    throw new Error('useMediaContext must be used within a MediaProvider');
  }
  return context;
};
