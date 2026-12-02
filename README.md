# TicketNinja — Full-Stack Event Discovery Platform

Full-stack event search and discovery web application built with **Angular 20**,
**Node.js / Express**, **MongoDB**, and **Google Cloud App Engine**, integrating
the **Ticketmaster Discovery API**, **Spotify Web API**, and **Google Geocoding
API**.

**[Try the Live Interactive Demo ↗](https://x1sauce.github.io/ticketninja/)**

The hosted GitHub Pages demo lets you test keyword autocomplete, location &
radius filtering, interactive venue seatmaps, Spotify artist discographies,
venue maps, and `localStorage`-backed Favorites with Undo toasts right in the
browser — no API keys required.

## Key Features

- **Geohashed Event Search (`/api/search`)** — Encodes user coordinates or
  geocoded addresses into 7-character geohashes (`ngeohash`) to query nearby
  concerts, sports, theater, and film events by keyword, category, and radius.
- **Debounced Autocomplete (`/api/suggest`)** — Live typeahead suggestions with
  full keyboard navigation (`↑`, `↓`, `Enter`) across attractions, venues, and
  events.
- **Rich Event Details & Spotify Enrichment (`/api/event/:id`, `/api/artist`)**
  — Normalizes Ticketmaster payloads (HD 16:9 image selection, price bands,
  status badges, seatmap URLs) and automatically enriches music events with
  Spotify follower counts, popularity scores, genres, and deduplicated album
  discographies.
- **Venue Guide (`/api/venue`)** — Surfaces box office hours, parking/transit
  notes, venue policies, and embedded map locations.
- **Persistent Favorites (`/api/favorites`)** — Optimistic UI updates with Undo
  toast notifications synced across `localStorage` and MongoDB via Mongoose.

## Architecture

```
front-end/ (Angular 20, Standalone Components, Signals, Reactive Forms)
    │
    ├── /api/search, /api/suggest, /api/event/:id, /api/venue, /api/geocode
    │       └── Express API ──► Ticketmaster Discovery API & Google Geocoding
    ├── /api/artist
    │       └── Express API ──► Spotify Web API (Client Credentials)
    └── /api/favorites
            └── Express API ──► MongoDB (Mongoose)

docs/ (Zero-backend interactive demo hosted on GitHub Pages)
```

## Running Locally (Full-Stack Mode)

1. **Configure backend environment variables:**
   ```bash
   cd back-end
   cp .env.example .env
   # Fill in TM_API_KEY, GOOGLE_API_KEY, SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, MONGODB_URI
   npm install
   npm run dev
   ```

2. **Start the Angular frontend (proxies `/api` to `localhost:8080`):**
   ```bash
   cd front-end
   npm install
   npm start
   ```

3. **Run backend tests:**
   ```bash
   cd back-end
   npm test
   ```

## Project Structure

```
.
├── front-end/                 # Angular 20 SPA (Search, Results, Details, Favorites)
├── back-end/                  # Node.js / Express REST API + Mongoose Favorites model
│   ├── server.js
│   ├── src/routes/            # events.js, spotify.js, favorites.js
│   ├── src/models/            # Favorites.js
│   ├── tests/                 # node:test unit tests
│   └── .env.example           # environment variable template
└── docs/                      # Live interactive static demo on GitHub Pages
```
