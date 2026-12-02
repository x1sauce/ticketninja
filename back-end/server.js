import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';

import eventsRouter from './src/routes/events.js';
import spotifyRoutes from './src/routes/spotify.js';
import favoritesRouter from './src/routes/favorites.js';

const app = express();
const PORT = process.env.PORT || 8080;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDir = path.join(__dirname, 'public', 'browser');

// Optional MongoDB persistence for Favorites
const mongoUri = process.env.MONGODB_URI;
if (mongoUri && /^mongodb(\+srv)?:\/\//.test(mongoUri)) {
  mongoose
    .connect(mongoUri)
    .then(() => console.log('Connected to MongoDB'))
    .catch((err) => console.error('MongoDB connection error:', err));

  const gracefulClose = async () => {
    try {
      await mongoose.connection.close();
      process.exit(0);
    } catch (err) {
      console.error('Error closing MongoDB:', err);
      process.exit(1);
    }
  };

  process.on('SIGINT', gracefulClose);
  process.on('SIGTERM', gracefulClose);
}

app.use(cors());
app.use(compression());
app.use(express.json());
app.use(morgan('dev'));

app.get('/health', (_req, res) => res.json({ ok: true }));
app.use('/api', eventsRouter);
app.use('/api/artist', spotifyRoutes);
app.use('/api/favorites', favoritesRouter);

// Serve built Angular bundle in production
app.use(express.static(frontendDir));
app.get('*', (_req, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

app.use((err, _req, res, _next) => {
  console.error('Server Error:', err);
  res.status(500).json({ error: 'Server error' });
});

app.listen(PORT, () => {
  console.log(`TicketNinja server running on http://localhost:${PORT}`);
});
