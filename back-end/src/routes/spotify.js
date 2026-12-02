import express from 'express';
import { SpotifyApi } from '@spotify/web-api-ts-sdk';
import dotenv from 'dotenv';

dotenv.config();

const router = express.Router();

let sdk = null;
function getSdk() {
  if (!sdk && process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET) {
    sdk = SpotifyApi.withClientCredentials(
      process.env.SPOTIFY_CLIENT_ID,
      process.env.SPOTIFY_CLIENT_SECRET
    );
  }
  return sdk;
}

async function getItunesFallback(artistName) {
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
      artistName
    )}&entity=album&limit=25&country=US`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const items = (data.results || []).filter(
      (r) =>
        r.artistName &&
        r.artistName.toLowerCase().includes(artistName.toLowerCase().split(' ')[0])
    );
    const list = items.length ? items : data.results || [];
    if (!list.length) return null;

    const first = list[0];
    const albums = list
      .filter(
        (a, i, arr) =>
          a.collectionName &&
          arr.findIndex(
            (b) => b.collectionName?.toLowerCase() === a.collectionName.toLowerCase()
          ) === i
      )
      .slice(0, 16)
      .map((a) => ({
        name: a.collectionName,
        image: (a.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
        url: a.collectionViewUrl || '',
        release_date: (a.releaseDate || '').slice(0, 10),
        total_tracks: a.trackCount || 0,
      }));

    const genres = [...new Set(list.map((a) => a.primaryGenreName).filter(Boolean))];
    return {
      name: first.artistName || artistName,
      followers: null,
      popularity: null,
      genres,
      spotifyUrl: first.artistViewUrl || '',
      image: albums[0]?.image || '',
      albums,
    };
  } catch (err) {
    console.warn('[iTunes fallback error]', err.message);
    return null;
  }
}

export async function getArtistData(artistName) {
  const client = getSdk();
  if (client) {
    try {
      const result = await client.search(artistName, ['artist']);
      const artist = result.artists.items?.[0];
      if (artist) {
        const token = await client.getAccessToken();
        const res = await fetch(
          `https://api.spotify.com/v1/artists/${artist.id}/albums?include_groups=album,single,appears_on,compilation&market=US&limit=30`,
          { headers: { Authorization: `Bearer ${token.access_token}` } }
        );
        const albumsResponse = await res.json();

        const albums = (albumsResponse.items || [])
          .filter(
            (a, i, arr) =>
              a.name &&
              arr.findIndex((b) => b.name.toLowerCase() === a.name.toLowerCase()) === i
          )
          .map((a) => ({
            name: a.name,
            image: a.images?.[0]?.url ?? '',
            url: a.external_urls?.spotify ?? '',
            release_date: a.release_date,
            total_tracks: a.total_tracks,
          }));

        return {
          name: artist.name,
          followers: artist.followers?.total ?? 0,
          popularity: artist.popularity ?? 0,
          genres: artist.genres ?? [],
          spotifyUrl: artist.external_urls?.spotify ?? '',
          image: artist.images?.[0]?.url ?? '',
          albums,
        };
      }
    } catch (err) {
      console.warn('[Spotify API unavailable, falling back to iTunes]', err.message);
    }
  }

  return await getItunesFallback(artistName);
}

router.get('/', async (req, res) => {
  try {
    const { name } = req.query;
    if (!name) return res.status(400).json({ error: 'Missing artist name' });

    const data = await getArtistData(String(name));
    if (!data) {
      return res.status(404).json({ error: 'Artist not found' });
    }
    return res.json(data);
  } catch (err) {
    console.error('[ERROR] /api/artist route failed:', err);
    if (!res.headersSent) {
      return res.status(500).json({ error: 'Server error' });
    }
  }
});

export default router;
