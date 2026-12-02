# TicketNinja — Full-Stack Event Discovery Platform

Responsive full-stack event search and discovery web application built with
**Angular 20**, **Node.js / Express**, and **MongoDB**, integrating the
**Ticketmaster Discovery API**, **Spotify Web API**, and **Google Geocoding
API** (with free OpenStreetMap Nominatim and iTunes fallbacks).

**[Launch TicketNinja Live ↗](https://ticketninja.onrender.com/)** *(free-tier Render instance may take ~20–30s to wake on first request)*

## Key Features

- **Live Geohashed Event Search (`/api/search`)** — Resolves manual locations
  via `/api/geocode` or auto-detected coordinates, encodes them into
  7-character geohashes (`ngeohash`), and queries live Ticketmaster events by
  keyword, category, and radius.
- **Real-Time Autocomplete (`/api/suggest`)** — Debounced typeahead querying
  Ticketmaster suggestions across attractions, venues, and events with full
  keyboard navigation (`↑`, `↓`, `Enter`).
- **Event Details & Spotify Enrichment (`/api/event/:id`, `/api/artist`)** —
  Normalizes Ticketmaster payloads (HD 16:9 image selection, price bands,
  status badges, seatmaps) and enriches music events with live Spotify follower
  counts, popularity scores, genres, and deduplicated album discographies.
- **Venue Guide (`/api/venue`)** — Box office hours, parking details, venue
  rules, and embedded map links.
- **Persistent Favorites (`/api/favorites`)** — Optimistic UI updates with Undo
  toast notifications (`ngx-sonner`) synced across `localStorage` and MongoDB
  (with graceful in-memory fallback when MongoDB is unconfigured).

## Architecture

```
front-end/ (Angular 20 · Standalone Components · Signals · Reactive Forms · Bootstrap 5)
    │
    ├── /api/search, /api/suggest, /api/event/:id, /api/venue, /api/geocode
    │       └── Express API ──► Ticketmaster Discovery API & Google Geocoding
    ├── /api/artist
    │       └── Express API ──► Spotify Web API (Client Credentials)
    └── /api/favorites
            └── Express API ──► MongoDB (Mongoose)
```

## Running Locally

1. **Configure environment variables:**
   ```bash
   cd back-end
   cp .env.example .env
   # Add TM_API_KEY, GOOGLE_API_KEY, SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, MONGODB_URI
   ```

2. **Development mode (Angular dev server + Express API):**
   ```bash
   # Terminal 1 — Express backend (port 8080)
   cd back-end && npm install && npm run dev

   # Terminal 2 — Angular frontend (proxies /api -> localhost:8080)
   cd front-end && npm install && npm start
   ```

3. **Production build (single unified Node server serving Angular + API):**
   ```bash
   npm run build
   npm start
   ```

4. **Run tests:**
   ```bash
   npm test
   ```

## Deploying to Render / Google Cloud

This repository includes a [`render.yaml`](render.yaml) Blueprint (free tier
Node web service with `/health` check) that builds the Angular production
bundle into `back-end/public/browser` and serves both the SPA and REST API from
one Express server. Set `TM_API_KEY`, `GOOGLE_API_KEY`, `SPOTIFY_CLIENT_ID`,
`SPOTIFY_CLIENT_SECRET`, and `MONGODB_URI` in your cloud provider's environment
settings.

## Project Structure

```
.
├── front-end/                 # Angular 20 SPA (Search, Results, Details, Favorites)
├── back-end/                  # Node.js / Express REST API + Mongoose Favorites model
│   ├── server.js
│   ├── src/lib/normalizers.js # Ticketmaster response normalization helpers
│   ├── src/routes/            # events.js, spotify.js, favorites.js
│   ├── src/models/            # Favorites.js
│   ├── tests/                 # node:test unit tests
│   └── .env.example           # environment variable template
├── package.json               # unified build / start / test scripts
└── render.yaml                # Render Blueprint deployment config
```
