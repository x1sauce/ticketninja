import { CITIES, EVENTS, VENUES } from './data.js';

const STORAGE_KEY = 'ticketninja.demo.favorites';

const state = {
  view: 'search',
  previousView: 'search',
  selectedEventId: null,
  activeTab: 'info',
  favorites: loadFavorites(),
  results: EVENTS.filter((e) => e.city === 'Los Angeles, CA'),
  acIndex: -1,
};

let venueMap = null;

function loadFavorites() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function saveFavorites() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.favorites));
  } catch {
    // Ignore storage quota issues
  }
  updateFavBadge();
}

function isFav(id) {
  return state.favorites.includes(id);
}

function haversineMiles(lat1, lng1, lat2, lng2) {
  const R = 3958.8;
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLng = (lng2 - lng1) * toRad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

function escapeHtml(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function showToast(message, undoFn = null) {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span>${escapeHtml(message)}</span>`;
  if (undoFn) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-undo';
    btn.textContent = 'Undo';
    btn.addEventListener('click', () => {
      undoFn();
      el.remove();
    });
    el.appendChild(btn);
  }
  container.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

function toggleFavorite(eventId, e) {
  if (e) e.stopPropagation();
  const ev = EVENTS.find((x) => x.id === eventId);
  if (!ev) return;

  if (isFav(eventId)) {
    state.favorites = state.favorites.filter((id) => id !== eventId);
    saveFavorites();
    showToast(`Removed "${ev.name}" from favorites`, () => {
      if (!isFav(eventId)) {
        state.favorites = [...state.favorites, eventId];
        saveFavorites();
        rerenderCurrent();
      }
    });
  } else {
    state.favorites = [...state.favorites, eventId];
    saveFavorites();
    showToast(`Saved "${ev.name}" to favorites`);
  }
  rerenderCurrent();
}

function updateFavBadge() {
  document.getElementById('fav-badge').textContent = String(state.favorites.length);
}

function switchView(view) {
  state.view = view;
  document.getElementById('view-search').classList.toggle('is-hidden', view !== 'search');
  document.getElementById('view-details').classList.toggle('is-hidden', view !== 'details');
  document.getElementById('view-favorites').classList.toggle('is-hidden', view !== 'favorites');
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.nav === view);
  });
  rerenderCurrent();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function rerenderCurrent() {
  if (state.view === 'search') renderEventsGrid('events-grid', state.results);
  if (state.view === 'favorites') renderFavorites();
  if (state.view === 'details' && state.selectedEventId) renderDetails(state.selectedEventId);
}

function eventCardMarkup(ev) {
  const fav = isFav(ev.id);
  const [c1, c2] = ev.accent;
  return `
    <article class="event-card" data-open-event="${ev.id}">
      <div class="event-poster" style="background:linear-gradient(135deg, ${c1}, ${c2})">
        <div class="poster-top">
          <span class="genre-pill">${escapeHtml(ev.category)}</span>
          <button type="button" class="heart-btn ${fav ? 'is-fav' : ''}" data-fav-id="${ev.id}" aria-label="Toggle favorite">
            ${fav ? '♥' : '♡'}
          </button>
        </div>
        <div class="poster-date">${escapeHtml(ev.dateTimeFormatted)}</div>
      </div>
      <div class="event-body">
        <h3 class="event-name">${escapeHtml(ev.name)}</h3>
        <p class="event-venue">${escapeHtml(ev.venue)} · ${escapeHtml(ev.city)}</p>
        <div class="event-foot">
          <span class="status-badge" style="background:${ev.ticketStatusColor}">${escapeHtml(ev.ticketStatusLabel)}</span>
          <span class="price-tag">${escapeHtml(ev.priceRange)}</span>
        </div>
      </div>
    </article>
  `;
}

function renderEventsGrid(containerId, list) {
  const grid = document.getElementById(containerId);
  if (!list.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><strong>No matching events found.</strong><br>Try broadening the radius, switching city, or picking one of the quick filters above.</div>`;
    return;
  }
  grid.innerHTML = list.map(eventCardMarkup).join('');
  grid.querySelectorAll('[data-open-event]').forEach((card) => {
    card.addEventListener('click', () => openDetails(card.dataset.openEvent));
  });
  grid.querySelectorAll('[data-fav-id]').forEach((btn) => {
    btn.addEventListener('click', (e) => toggleFavorite(btn.dataset.favId, e));
  });
}

function renderFavorites() {
  const favEvents = EVENTS.filter((ev) => state.favorites.includes(ev.id));
  document.getElementById('fav-meta').textContent = `${favEvents.length} saved event${
    favEvents.length === 1 ? '' : 's'
  }`;
  renderEventsGrid('favorites-grid', favEvents);
}

function openDetails(eventId) {
  state.previousView = state.view === 'details' ? state.previousView : state.view;
  state.selectedEventId = eventId;
  state.activeTab = 'info';
  switchView('details');
}

function buildSeatmapSvg(layout) {
  const sections =
    layout === 'theater'
      ? [
          { d: 'M70,40 L290,40 L275,90 L85,90 Z', label: 'Orchestra Pit', price: '$210–$295', color: '#2563eb' },
          { d: 'M55,98 L305,98 L295,155 L65,155 Z', label: 'Center Orchestra', price: '$140–$215', color: '#3b82f6' },
          { d: 'M40,164 L320,164 L310,210 L50,210 Z', label: 'Mezzanine', price: '$79–$135', color: '#60a5fa' },
        ]
      : [
          { d: 'M105,65 L255,65 L255,145 L105,145 Z', label: 'Floor / Courtside', price: '$320–$950', color: '#2563eb' },
          { d: 'M60,35 L300,35 L300,60 L60,60 Z', label: 'Lower Bowl North', price: '$165–$310', color: '#3b82f6' },
          { d: 'M60,150 L300,150 L300,175 L60,175 Z', label: 'Lower Bowl South', price: '$165–$310', color: '#3b82f6' },
          { d: 'M28,60 L55,60 L55,150 L28,150 Z', label: 'Club West', price: '$125–$220', color: '#60a5fa' },
          { d: 'M305,60 L332,60 L332,150 L305,150 Z', label: 'Club East', price: '$125–$220', color: '#60a5fa' },
          { d: 'M40,183 L320,183 L320,208 L40,208 Z', label: 'Upper Deck', price: '$68–$130', color: '#93c5fd' },
        ];

  return `
    <svg viewBox="0 0 360 220" style="width:100%;height:auto;display:block">
      <rect x="120" y="6" width="120" height="22" rx="6" fill="#111827"/>
      <text x="180" y="21" text-anchor="middle" fill="#fff" font-size="11" font-family="IBM Plex Mono, monospace">STAGE / COURT</text>
      ${sections
        .map(
          (s) =>
            `<path class="seat-section" d="${s.d}" fill="${s.color}" stroke="#fff" stroke-width="2" data-seat="${escapeHtml(s.label)} · ${escapeHtml(s.price)}"/>`
        )
        .join('')}
    </svg>
    <div class="seatmap-tooltip" id="seatmap-tooltip">Hover a seating section to inspect tier &amp; price band</div>
  `;
}

function renderDetails(eventId) {
  const ev = EVENTS.find((x) => x.id === eventId);
  if (!ev) return;
  const venue = VENUES[ev.venue];
  const fav = isFav(ev.id);
  const [c1, c2] = ev.accent;

  const tabs = [
    { id: 'info', label: 'Event Info & Seatmap' },
    ...(ev.spotify ? [{ id: 'artist', label: 'Spotify Artist & Discography' }] : []),
    { id: 'venue', label: 'Venue & Map' },
  ];

  let paneHtml = '';
  if (state.activeTab === 'info') {
    paneHtml = `
      <div class="info-grid">
        <div class="meta-list">
          <div><div class="meta-label">Date &amp; Time</div><div class="meta-val">${escapeHtml(ev.dateTimeFormatted)}</div></div>
          <div><div class="meta-label">Artists / Teams</div><div class="meta-val">${ev.artists.map((a) => escapeHtml(a.name)).join(' · ')}</div></div>
          <div><div class="meta-label">Venue</div><div class="meta-val">${escapeHtml(venue.fullAddress)}</div></div>
          <div><div class="meta-label">Genres</div><div class="meta-val">${escapeHtml(ev.genre)}</div></div>
          <div><div class="meta-label">Price Range</div><div class="meta-val">${escapeHtml(ev.priceRange)}</div></div>
          <div>
            <div class="meta-label">Ticket Status</div>
            <span class="status-badge" style="background:${ev.ticketStatusColor}">${escapeHtml(ev.ticketStatusLabel)}</span>
          </div>
        </div>
        <div class="seatmap-box">
          <div class="meta-label" style="margin-bottom:8px">Interactive Venue Seatmap</div>
          ${buildSeatmapSvg(ev.seatLayout)}
        </div>
      </div>
    `;
  } else if (state.activeTab === 'artist' && ev.spotify) {
    const sp = ev.spotify;
    paneHtml = `
      <div class="artist-header">
        <div class="artist-avatar">${escapeHtml(sp.name[0])}</div>
        <div>
          <h2 style="margin:0 0 6px">${escapeHtml(sp.name)}</h2>
          <div style="font-family:var(--mono);font-size:12.5px;color:var(--muted)">
            ${sp.followers.toLocaleString()} Spotify followers · Popularity ${sp.popularity}/100
          </div>
          <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">
            ${sp.genres.map((g) => `<span class="chip" style="cursor:default">${escapeHtml(g)}</span>`).join('')}
          </div>
        </div>
      </div>
      <div class="meta-label" style="margin-bottom:10px">Selected Discography</div>
      <div class="albums-grid">
        ${sp.albums
          .map(
            (alb, idx) => `
          <div class="album-card">
            <div class="album-art" style="background:linear-gradient(135deg,${c1},${c2});opacity:${1 - idx * 0.12}">♪</div>
            <div style="font-weight:700;font-size:13.5px;margin-bottom:4px">${escapeHtml(alb.name)}</div>
            <div style="font-family:var(--mono);font-size:11px;color:var(--muted)">${escapeHtml(alb.release_date)} · ${alb.total_tracks} tracks</div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  } else if (state.activeTab === 'venue' && venue) {
    paneHtml = `
      <div class="venue-grid">
        <div class="meta-list">
          <div><div class="meta-label">Venue</div><div class="meta-val">${escapeHtml(venue.name)}</div></div>
          <div><div class="meta-label">Address</div><div class="meta-val">${escapeHtml(venue.fullAddress)}</div></div>
          <div><div class="meta-label">Box Office Hours</div><div style="font-size:13.5px;color:var(--muted)">${escapeHtml(venue.openHours)}</div></div>
          <div><div class="meta-label">Parking &amp; Transit</div><div style="font-size:13.5px;color:var(--muted)">${escapeHtml(venue.parking)}</div></div>
          <div><div class="meta-label">General Rules</div><div style="font-size:13.5px;color:var(--muted)">${escapeHtml(venue.generalRule)}</div></div>
          <div><div class="meta-label">Child Policy</div><div style="font-size:13.5px;color:var(--muted)">${escapeHtml(venue.childRule)}</div></div>
        </div>
        <div>
          <div class="meta-label" style="margin-bottom:8px">Venue Location Map</div>
          <div id="venue-map"></div>
        </div>
      </div>
    `;
  }

  const card = document.getElementById('details-card');
  card.innerHTML = `
    <div class="details-hero" style="background:linear-gradient(135deg, ${c1}, ${c2})">
      <div>
        <span class="genre-pill">${escapeHtml(ev.genre)}</span>
        <h1>${escapeHtml(ev.name)}</h1>
        <div style="font-family:var(--mono);font-size:12.5px;opacity:0.9">${escapeHtml(ev.dateTimeFormatted)} · ${escapeHtml(ev.venue)}</div>
      </div>
      <button type="button" class="btn-ghost" id="details-fav-btn" style="background:#fff;color:${fav ? 'var(--danger)' : 'var(--ink)'}">
        ${fav ? '♥ Saved in Favorites' : '♡ Add to Favorites'}
      </button>
    </div>
    <div class="details-tabs">
      ${tabs
        .map(
          (t) =>
            `<button type="button" class="tab-btn ${t.id === state.activeTab ? 'is-active' : ''}" data-tab="${t.id}">${t.label}</button>`
        )
        .join('')}
    </div>
    <div class="details-pane">${paneHtml}</div>
  `;

  document.getElementById('details-fav-btn').addEventListener('click', () => toggleFavorite(ev.id));
  card.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.tab;
      renderDetails(eventId);
    });
  });

  // Wire seatmap hover
  card.querySelectorAll('.seat-section').forEach((path) => {
    path.addEventListener('mouseenter', () => {
      const tip = document.getElementById('seatmap-tooltip');
      if (tip) tip.textContent = path.dataset.seat;
    });
  });

  // Wire Leaflet venue map
  if (state.activeTab === 'venue' && venue && window.L) {
    if (venueMap) {
      venueMap.remove();
      venueMap = null;
    }
    setTimeout(() => {
      const mapEl = document.getElementById('venue-map');
      if (!mapEl) return;
      venueMap = L.map(mapEl).setView([venue.lat, venue.lng], 15);
      L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      }).addTo(venueMap);
      L.marker([venue.lat, venue.lng]).addTo(venueMap).bindPopup(`<strong>${escapeHtml(venue.name)}</strong>`).openPopup();
    }, 30);
  }
}

function runSearch() {
  const kw = document.getElementById('kw-input').value.trim().toLowerCase();
  const cat = document.getElementById('cat-select').value;
  const auto = document.getElementById('auto-loc').checked;
  const locText = auto ? 'los angeles' : document.getElementById('loc-input').value.trim().toLowerCase();
  const dist = Number(document.getElementById('dist-input').value || 50);

  const city = CITIES[locText] || null;

  const filtered = EVENTS.filter((ev) => {
    if (cat !== 'All' && ev.category !== cat) return false;
    if (kw) {
      const hay = `${ev.name} ${ev.venue} ${ev.genre} ${ev.city} ${ev.artists.map((a) => a.name).join(' ')}`.toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    if (city) {
      const miles = haversineMiles(city.lat, city.lng, ev.lat, ev.lng);
      if (miles > dist) return false;
    } else if (locText) {
      if (!ev.city.toLowerCase().includes(locText)) return false;
    }
    return true;
  });

  state.results = filtered;
  document.getElementById('results-heading').textContent = kw
    ? `Results for “${document.getElementById('kw-input').value.trim()}”`
    : city
      ? `Events near ${city.label}`
      : 'Matching Events';
  document.getElementById('results-meta').textContent = `${filtered.length} event${
    filtered.length === 1 ? '' : 's'
  } · radius ${dist} mi`;
  renderEventsGrid('events-grid', filtered);
}

function buildSuggestions(query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const pool = new Set();
  for (const ev of EVENTS) {
    pool.add(ev.name);
    pool.add(ev.venue);
    ev.artists.forEach((a) => pool.add(a.name));
  }
  return [...pool].filter((item) => item.toLowerCase().includes(q)).slice(0, 7);
}

function wireAutocomplete() {
  const input = document.getElementById('kw-input');
  const list = document.getElementById('ac-list');

  function renderAc(items) {
    if (!items.length) {
      list.classList.add('is-hidden');
      list.innerHTML = '';
      return;
    }
    list.classList.remove('is-hidden');
    list.innerHTML = items
      .map(
        (text, i) =>
          `<button type="button" class="autocomplete-item ${i === state.acIndex ? 'is-active' : ''}" data-ac="${escapeHtml(text)}">${escapeHtml(text)}</button>`
      )
      .join('');
    list.querySelectorAll('[data-ac]').forEach((btn) => {
      btn.addEventListener('mousedown', () => {
        input.value = btn.dataset.ac;
        list.classList.add('is-hidden');
        runSearch();
      });
    });
  }

  input.addEventListener('input', () => {
    state.acIndex = -1;
    renderAc(buildSuggestions(input.value));
  });

  input.addEventListener('keydown', (e) => {
    const items = buildSuggestions(input.value);
    if (!items.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      state.acIndex = (state.acIndex + 1) % items.length;
      renderAc(items);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      state.acIndex = (state.acIndex - 1 + items.length) % items.length;
      renderAc(items);
    } else if (e.key === 'Enter' && state.acIndex >= 0) {
      e.preventDefault();
      input.value = items[state.acIndex];
      list.classList.add('is-hidden');
      runSearch();
    }
  });

  input.addEventListener('blur', () => setTimeout(() => list.classList.add('is-hidden'), 140));
}

function boot() {
  updateFavBadge();
  wireAutocomplete();

  document.getElementById('brand-home').addEventListener('click', () => switchView('search'));
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.nav));
  });
  document.getElementById('back-btn').addEventListener('click', () => switchView(state.previousView));

  document.getElementById('auto-loc').addEventListener('change', (e) => {
    const locInput = document.getElementById('loc-input');
    locInput.disabled = e.target.checked;
    if (e.target.checked) locInput.value = 'Los Angeles (Auto-detected)';
    else locInput.value = 'Los Angeles';
  });

  document.getElementById('search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    runSearch();
  });

  document.getElementById('clear-btn').addEventListener('click', () => {
    document.getElementById('kw-input').value = '';
    document.getElementById('cat-select').value = 'All';
    document.getElementById('auto-loc').checked = false;
    document.getElementById('loc-input').disabled = false;
    document.getElementById('loc-input').value = 'Los Angeles';
    document.getElementById('dist-input').value = '25';
    runSearch();
  });

  document.querySelectorAll('[data-quick]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const kw = document.getElementById('kw-input');
      const cat = document.getElementById('cat-select');
      const loc = document.getElementById('loc-input');
      const dist = document.getElementById('dist-input');
      document.getElementById('auto-loc').checked = false;
      loc.disabled = false;
      kw.value = '';
      cat.value = 'All';
      dist.value = '25';

      switch (chip.dataset.quick) {
        case 'all-la': loc.value = 'Los Angeles'; break;
        case 'music': cat.value = 'Music'; loc.value = ''; dist.value = '3000'; break;
        case 'nba': kw.value = 'NBA'; loc.value = ''; dist.value = '3000'; break;
        case 'sf': loc.value = 'San Francisco'; break;
        case 'nyc': loc.value = 'New York'; break;
        case 'all-us': loc.value = ''; dist.value = '3000'; break;
      }
      runSearch();
    });
  });

  runSearch();
}

boot();
