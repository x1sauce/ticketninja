import express from 'express';
import ngeohash from 'ngeohash';
import { getArtistData } from './spotify.js';
import {
  SEGMENT_IDS,
  formatPriceRange,
  fullAddress,
  normEventRow,
  pickGenre,
  ticketStatusColor,
} from '../lib/normalizers.js';

const router = express.Router();

const TM_API_KEY = process.env.TM_API_KEY;
const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;
const TM_BASE = 'https://app.ticketmaster.com/discovery/v2';

async function geocodeLocation(location) {
  if (!location) return null;
  const encoded = encodeURIComponent(location);

  if (GOOGLE_API_KEY) {
    try {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encoded}&key=${GOOGLE_API_KEY}`;
      const r = await fetch(url);
      if (r.ok) {
        const j = await r.json();
        if (j.results?.length) return j.results[0].geometry.location; // { lat, lng }
      }
    } catch (err) {
      console.warn('[WARN] Google geocoding unavailable, falling back to Nominatim:', err.message);
    }
  }

  // Free OpenStreetMap Nominatim fallback when Google Geocoding is unavailable
  const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encoded}`;
  const nr = await fetch(nomUrl, {
    headers: { 'User-Agent': 'TicketNinja/1.0 (https://github.com/x1sauce/ticketninja)' },
  });
  if (!nr.ok) throw new Error(`Geocoding failed: ${nr.status}`);
  const nj = await nr.json();
  if (!Array.isArray(nj) || !nj.length) return null;
  return { lat: parseFloat(nj[0].lat), lng: parseFloat(nj[0].lon) };
}

/* ------------------------ API Routes ------------------------ */

router.get('/geocode', async (req, res) => {
  try {
    const { address = '' } = req.query;
    if (!String(address).trim()) {
      return res.status(400).json({ error: 'address is required' });
    }
    const loc = await geocodeLocation(String(address));
    if (!loc) return res.status(404).json({ error: 'Location not found' });
    return res.json(loc);
  } catch (err) {
    console.error('[ERROR] /api/geocode failed:', err);
    return res.status(500).json({ error: 'Geocoding failed' });
  }
});

router.get('/search', async (req, res) => {
  try {
    const { keyword = '', distance = '10', category = 'Default', lat, lng, location } = req.query;

    let latNum = parseFloat(lat);
    let lngNum = parseFloat(lng);

    if ((!latNum || !lngNum) && location) {
      try {
        const geo = await geocodeLocation(location);
        if (geo) {
          latNum = geo.lat;
          lngNum = geo.lng;
        }
      } catch (e) {
        console.error('[WARN] Geocoding failed:', e.message);
      }
    }

    if (!keyword || !latNum || !lngNum) {
      return res.status(400).json({ error: 'Missing keyword or valid location' });
    }

    const geoPoint = ngeohash.encode(latNum, lngNum, 7);
    const params = new URLSearchParams({
      apikey: TM_API_KEY,
      keyword: String(keyword),
      radius: String(distance || '10'),
      unit: 'miles',
      geoPoint,
    });

    const seg = SEGMENT_IDS[category];
    if (seg) params.set('segmentId', seg);

    const url = `${TM_BASE}/events.json?${params.toString()}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`Ticketmaster API failed: ${r.status}`);
    const j = await r.json();

    const events = (j?._embedded?.events || []).map(normEventRow);
    res.json(events);
  } catch (err) {
    console.error('[ERROR] /api/search failed:', err);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

router.get('/event/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const url = `${TM_BASE}/events/${encodeURIComponent(id)}.json?apikey=${TM_API_KEY}`;
    const r = await fetch(url);
    if (!r.ok) return res.status(r.status).json({ error: 'Event not found' });
    const e = await r.json();

    const dateStr = e.dates?.start?.localDate;
    const timeStr = e.dates?.start?.localTime;
    let formattedDateTime = 'N/A';
    if (dateStr && timeStr) {
      const dateObj = new Date(`${dateStr}T${timeStr}`);
      formattedDateTime = dateObj
        .toLocaleString('en-US', {
          month: 'short',
          day: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        })
        .replace(',', '')
        .toUpperCase();
    }

    const details = {
      id: e.id,
      name: e.name ?? '',
      dateLocal: e?.dates?.start?.localDate ?? '',
      timeLocal: e?.dates?.start?.localTime ?? '',
      dateTimeFormatted: formattedDateTime,
      artists: (e?._embedded?.attractions || []).map((a) => ({
        name: a.name,
        url: a.url,
      })),
      venue: e?._embedded?.venues?.[0]?.name ?? '',
      address: fullAddress(e?._embedded?.venues?.[0]),
      ticketStatus: e?.dates?.status?.code ?? '',
      ticketStatusColor: ticketStatusColor(e?.dates?.status?.code),
      buyTicketAt: e?.url ?? '',
      seatmap: e?.seatmap?.staticUrl ?? '',
      priceRange: formatPriceRange(e?.priceRanges),
      genre: pickGenre(e?.classifications),
    };

    const isMusic = (details.genre || '').toLowerCase().includes('music');
    if (isMusic && details.artists?.length) {
      details.spotify = await getArtistData(details.artists[0].name);
    }

    res.json(details);
  } catch (err) {
    console.error('[ERROR] /api/event failed:', err);
    res.status(500).json({ error: 'Failed to fetch event details' });
  }
});

router.get('/venue', async (req, res) => {
  try {
    const { name } = req.query;
    if (!name) return res.status(400).json({ error: 'name is required' });

    const params = new URLSearchParams({
      apikey: TM_API_KEY,
      keyword: String(name),
      size: '1',
    });

    const url = `${TM_BASE}/venues.json?${params.toString()}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`Venue lookup failed: ${r.status}`);
    const j = await r.json();

    const v = j?._embedded?.venues?.[0];
    if (!v) return res.json(null);

    const pickLargestImage = (images) => {
      if (!Array.isArray(images) || images.length === 0) return '';
      const sorted = [...images].sort((a, b) => (b.width || 0) - (a.width || 0));
      return sorted[0]?.url || '';
    };

    res.json({
      name: v.name ?? '',
      fullAddress: [v.address?.line1, v.city?.name, v.state?.stateCode]
        .filter(Boolean)
        .join(', '),
      image: pickLargestImage(v.images),
      parking: v.parkingDetail || '',
      openHours: v.boxOfficeInfo?.openHoursDetail || '',
      generalRule: v.generalInfo?.generalRule || '',
      childRule: v.generalInfo?.childRule || '',
      googleMapsUrl:
        v.location?.latitude && v.location?.longitude
          ? `https://www.google.com/maps/search/?api=1&query=${v.location.latitude},${v.location.longitude}`
          : null,
      tmUrl: v.url || null,
    });
  } catch (err) {
    console.error('[ERROR] /api/venue failed:', err);
    res.status(500).json({ error: 'Failed to fetch venue' });
  }
});

router.get('/suggest', async (req, res) => {
  try {
    const { keyword = '' } = req.query;
    if (!keyword.trim()) return res.json([]);

    const url = `${TM_BASE}/suggest?apikey=${TM_API_KEY}&keyword=${encodeURIComponent(keyword)}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`Suggest API failed: ${r.status}`);
    const j = await r.json();

    const suggestions = [];
    if (j._embedded) {
      const { attractions = [], venues = [], events = [] } = j._embedded;
      attractions.forEach((a) => suggestions.push(a.name));
      venues.forEach((v) => suggestions.push(v.name));
      events.forEach((e) => suggestions.push(e.name));
    }

    res.json([...new Set(suggestions)].slice(0, 10));
  } catch (err) {
    console.error('[ERROR] /api/suggest failed:', err);
    res.status(500).json({ error: 'Failed to fetch suggestions' });
  }
});

export default router;
