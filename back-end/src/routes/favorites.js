import express from 'express';
import mongoose from 'mongoose';
import Favorite from '../models/Favorites.js';

const router = express.Router();
const memoryStore = new Map();

function dbReady() {
  return mongoose.connection.readyState === 1;
}

// GET all favorites
router.get('/', async (_req, res) => {
  try {
    if (!dbReady()) return res.json([...memoryStore.values()]);
    const favorites = await Favorite.find();
    return res.json(favorites);
  } catch (err) {
    console.error('Error loading favorites:', err);
    return res.status(500).json({ error: 'Error loading favorites' });
  }
});

// POST add a favorite
router.post('/', async (req, res) => {
  try {
    const payload = req.body || {};
    const eventId = payload.eventId ?? payload.id;
    const imageUrl = payload.imageUrl ?? payload.image;
    const date = payload.date ?? payload.dateLocal;

    if (!eventId) {
      return res.status(400).json({ error: 'eventId (or id) is required' });
    }

    const toSave = {
      eventId,
      name: payload.name,
      date,
      venue: payload.venue,
      imageUrl,
      genre: payload.genre,
      raw: payload,
    };

    if (!dbReady()) {
      memoryStore.set(String(eventId), toSave);
      return res.status(201).json(toSave);
    }

    const fav = await Favorite.create(toSave);
    return res.status(201).json(fav);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(200).json({ message: 'Already in favorites' });
    }
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: 'Validation failed', details: err.errors });
    }
    console.error('Error saving favorite:', err);
    return res.status(500).json({ error: 'Error saving favorite' });
  }
});

// DELETE remove a favorite
router.delete('/:id', async (req, res) => {
  try {
    if (!dbReady()) {
      memoryStore.delete(String(req.params.id));
      return res.json({ message: 'Deleted' });
    }
    await Favorite.deleteOne({ eventId: req.params.id });
    return res.json({ message: 'Deleted' });
  } catch (err) {
    console.error('Error deleting favorite:', err);
    return res.status(500).json({ error: 'Error deleting favorite' });
  }
});

export default router;
