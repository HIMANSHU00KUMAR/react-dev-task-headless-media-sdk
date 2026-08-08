# Headless Media SDK Ecosystem & Component Library

An enterprise-grade, framework-agnostic headless media SDK and pure UI component library monorepo. Demonstrates strict separation of concerns, cross-platform extensibility, responsive design, robust in-memory caching, request de-duplication, activity logging, and accessibility.

---

## 📂 Repository Structure

The project is structured as an npm workspaces monorepo:

```
├── media-core/              # Pure TypeScript Pexels SDK client (Zero UI/DOM/React)
├── media-react/             # React wrapper around media-core (React Context + Hooks)
├── media-native/            # Stub demonstrating React Native wrappers sharing the same contract
├── media-ui-react/          # Headless React UI hooks & prop-getters (No styles, pure state)
├── media-ui-native/         # Stub demonstrating React Native headless UI stubs
├── media-app/               # Demo web application wiring media-react and media-ui-react
├── .agents/
│   └── skills/
│       ├── wiring_data/
│       │   └── SKILL.md     # AI instruction: wiring SDK contexts and events
│       └── using_components/
│           └── SKILL.md     # AI instruction: mapping headless prop getters
├── package.json             # Root monorepo workspace configuration
└── tsconfig.json            # Base workspace TypeScript paths configuration
```

---

## 🏗️ Architecture & Dependency Isolation

This repository enforces strict dependency isolation rules, preventing leakage between libraries:

```
[media-app]
  ├── (uses data hooks) ──> [media-react] ──> (calls API / Events) ──> [media-core]
  └── (uses UI getters) ──> [media-ui-react] (Zero SDK/Core dependencies)
```

- **`media-core`**: Written in pure TypeScript. Has zero imports from React, react-native, or DOM-dependent APIs. Exposes Pexels search endpoints, single fetches, local caches, request de-duplications, and a custom EventEmitter.
- **`media-react`**: Thin platform wrapper adapting the SDK to React context lifecycles. It is the **only** layer that imports `media-core`. It manages dynamic key assignments, search pagination buffers, and handles auto-unsubscriptions.
- **`media-ui-react`**: Headless React component library. It contains **zero imports from core or wrappers**. It has no knowledge of Pexels or the SDK structure. It receives items, loading tokens, and event triggers solely as props, returning accessibility elements and hook states.
- **`media-app`**: The final customer layer. It is the **only place** that imports both `media-react` (for loading API data) and `media-ui-react` (for headless states) and wires them together.

---

## 🚀 Key Features

### 1. In-Memory Request Caching & De-Duplication
Inside `media-core/src/client.ts`, fetch requests are piped through an in-memory caching map (5-minute default TTL). When multiple overlapping calls target the same endpoint simultaneously (e.g. rapid pagination scroll triggers), the client identifies the pending promise and returns it to duplicate callers immediately, preventing redundant Pexels API calls.

### 2. Live Activity Logs Feed
The core SDK implements activity event emitters for `view` and `download`. When clicking cards, scrolling slides, or saving media, events are tracked. The wrapper hook `useMediaEvents` listens to these events, displaying a live dashboard trace in the demo web app.

### 3. Accessible Focus Trapping (`useLightbox`)
The Lightbox hook listens to key presses (Esc, Left Arrow, Right Arrow) and intercepts the Tab keys. When active, it searches the DOM inside the dialog container and loops focus between the first and last interactive tags, complying with standard WAI-ARIA modal dialog rules.

### 4. IntersectionObserver Reels Autoplay (`useReelSwiper`)
Reel videos vertical scrolls snap smoothly. The reels hook tracks viewport intersection rates. When a slide moves beyond 60% visibility, its HTML5 `<video>` is automatically played from the beginning while all other out-of-view videos are immediately paused.

---

## 🤖 AI Assistance & Skills Usage

This project was built with pair programming support. AI capabilities were steered by two custom training skills configured inside `.agents/skills/`:
1. **`.agents/skills/wiring_data/SKILL.md`**: Taught the AI how to structure Context wrappers, manage dynamic credential inputs, handle paginated responses, and hook into custom event systems.
2. **`.agents/skills/using_components/SKILL.md`**: Provided guidelines for mapping headless prop-getters and implementing custom layout properties (e.g. scroll snapping, video autoplay, focus wrap loops).

---

## 🛠️ Getting Started & Local Setup

### Prerequisites
- Node.js (v18 or later)
- Npm (v9 or later)

### Installation
1. Install dependencies from the root directory (this automatically builds symbolic links across npm workspace packages):
   ```bash
   npm install
   ```

2. Run the local development server:
   ```bash
   npm run dev
   ```

3. Open your browser and navigate to the displayed localhost URL (e.g., `http://localhost:5173`).

4. Authenticate by pasting your Pexels API key inside the setup modal. If you do not have a key, click the help link inside the card to register on Pexels and obtain one instantly.
