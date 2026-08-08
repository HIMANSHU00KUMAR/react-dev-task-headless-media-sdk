---
name: media-sdk-wiring-data
description: Teach AI tools how to setup providers, initialize Pexels SDK authentication keys, call paginated media search hooks, and track activity events in React.
---

# Skill: Wiring Data with Headless Media SDK Wrapper (`media-react`)

This skill teaches AI coding assistants how to configure client contexts and connect real-time event feeds from the `media-react` wrapper packages.

---

## 1. Provider Configuration

Ensure `MediaProvider` wraps your top-level layout (usually in `main.tsx` or `App.tsx`). It manages the stateful lifecycle of the framework-agnostic `MediaSDK` client.

```tsx
import { MediaProvider } from 'media-react';

export function RootLayout({ children }) {
  return (
    <MediaProvider apiKey="" cacheTtlMs={300000}>
      {children}
    </MediaProvider>
  );
}
```

### Authentication Lifecycle
Consumers set and clear Pexels API tokens by querying `useMediaContext()`. When `apiKey` is empty, hooks remain dormant to prevent rate blocks.

```tsx
import { useMediaContext } from 'media-react';

export function ApiKeyConfigForm() {
  const { apiKey, setApiKey, hasApiKey } = useMediaContext();
  
  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      const val = e.currentTarget.elements.namedItem('key').value;
      setApiKey(val);
    }}>
      <input name="key" defaultValue={apiKey} placeholder="Enter API Key" />
      <button type="submit">Authenticate</button>
    </form>
  );
}
```

---

## 2. Dynamic Pagination & Query Hooks

Use `useMediaSearch` to search assets or fetch default listings automatically.

### Parameters
The hook accepts a parameters object:
- `query`: Search term (string). If empty, falls back to Curated Photos or Popular Videos automatically.
- `type`: `'photo' | 'video'` (determines underlying Pexels endpoint).
- `perPage`: Number of results per request (default `15`).
- `enabled`: Condition to delay fetching (boolean).

### Return Value
Returns an object matching the `UseMediaListResult` contract:
```typescript
interface UseMediaListResult<T> {
  items: T[];             // Photo[] or Video[]
  loading: boolean;       // Active network load indicator
  error: Error | null;    // Request exception structure
  hasMore: boolean;       // Cursor tracking indicator
  loadMore: () => void;   // Fetch subsequent pages
  refresh: () => void;    // Reset stack and refetch page 1
}
```

### Usage Sample
```tsx
import { useMediaSearch } from 'media-react';

export function MediaSearchFeed({ query, type }) {
  const { items, loading, error, hasMore, loadMore } = useMediaSearch({
    query,
    type,
    perPage: 12
  });

  return (
    <div>
      {/* Map items ... */}
      {hasMore && !loading && <button onClick={loadMore}>Next Page</button>}
    </div>
  );
}
```

---

## 3. Subscribing to SDK Activity Events

The core SDK emits event streams whenever items are viewed or downloaded. Use the lifecycle helper hook `useMediaEvents` to register listeners (e.g. logging to an analytics console or dashboard).

```tsx
import { useMediaEvents } from 'media-react';

export function EventLogger() {
  useMediaEvents({
    onView: (payload) => {
      console.log(`User viewed ${payload.type} with ID: ${payload.id}`);
    },
    onDownload: (payload) => {
      console.log(`User initiated download of ${payload.type} ID: ${payload.id}`);
    }
  });

  return <div className="event-logger">Listening...</div>;
}
```
