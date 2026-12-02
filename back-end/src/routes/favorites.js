import express from 'express';
import Favorite from '../models/Favorites.js';

const router = express.Router();

// GET all favorites
router.get('/', async (req, res) => {
  const favorites = await Favorite.find();
  res.json(favorites);
});

// POST add a favorite
router.post('/', async (req, res) => {
  try {
    // Normalize incoming payload: accept either { id } or { eventId }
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

    const fav = await Favorite.create(toSave);
    res.status(201).json(fav);
  } catch (err) {
    // Duplicate key (already exists)
    if (err.code === 11000) {
      return res.status(200).json({ message: 'Already in favorites' });
    }

    // Mongoose validation errors -> 400
    if (err.name === 'ValidationError') {
      console.error('Validation error saving favorite:', err.message);
      return res.status(400).json({ error: 'Validation failed', details: err.errors });
    }

    console.error('Error saving favorite:', err);
    res.status(500).json({ error: 'Error saving favorite' });
  }
});

// DELETE remove a favorite
router.delete('/:id', async (req, res) => {
  await Favorite.deleteOne({ eventId: req.params.id });
  res.json({ message: 'Deleted' });
});

export default router;
