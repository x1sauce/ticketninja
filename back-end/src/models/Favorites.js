import mongoose from 'mongoose';

const favoriteSchema = new mongoose.Schema({
  eventId: { type: String, required: true, unique: true },
  name: String,
  date: String,
  venue: String,
  imageUrl: String,
  genre: String,
  raw: Object,
});

const Favorite = mongoose.model('Favorite', favoriteSchema);
export default Favorite;