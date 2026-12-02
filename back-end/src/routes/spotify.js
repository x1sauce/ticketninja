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

export async function getArtistData(artistName) {
  const client = getSdk();
  if (!client) return null;

  try {
    const result = await client.search(artistName, ['artist']);
    const artist = result.artists.items?.[0];
    if (!artist) return null;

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
  } catch (err) {
    console.error('[Spotify API Error]', err);
    return null;
  }
}

router.get('/', async (req, res) => {
  try {
    const { name } = req.query;
    if (!name) return res.status(400).json({ error: 'Missing artist name' });

    const data = await getArtistData(String(name));
    if (!data) {
      return res.status(404).json({ error: 'Artist not found or Spotify unavailable' });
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
