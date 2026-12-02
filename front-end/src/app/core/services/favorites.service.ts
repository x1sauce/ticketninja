import { Injectable, signal } from '@angular/core';
import { toast } from 'ngx-sonner';

export interface FavoriteEvent {
  id: string;
  name: string;
  image: string;
  date?: string;
  venue?: string;
  genre?: string;
}

@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private _favorites = signal<FavoriteEvent[]>([]);

  constructor() {
    const saved = JSON.parse(localStorage.getItem('favorites') || '[]');
    this._favorites.set(saved);
  }

  favorites() {
    return this._favorites();
  }

  toggleFavorite(event: FavoriteEvent) {
    const favs = [...this._favorites()];
    const idx = favs.findIndex((f) => f.id === event.id);
    const isFav = idx !== -1;

    if (isFav) {
      favs.splice(idx, 1);
      this._favorites.set(favs);
      localStorage.setItem('favorites', JSON.stringify(favs));

      // Remove from backend as well
      (async () => {
        try {
          await fetch(`/api/favorites/${encodeURIComponent(event.id)}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
          });
        } catch (err) {
          console.warn('Failed to delete favorite on server:', err);
        }
      })();

      toast.warning(`${event.name} removed from favorites!`, {
        duration: 3000,
        action: {
          label: 'Undo',
          onClick: () => {
            favs.push(event);
            this._favorites.set(favs);
            localStorage.setItem('favorites', JSON.stringify(favs));
            // Re-add to backend on undo
            (async () => {
              try {
                await fetch('/api/favorites', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    id: event.id,
                    name: event.name,
                    image: event.image,
                    date: event.date,
                    venue: event.venue,
                    genre: event.genre,
                  }),
                });
              } catch (err) {
                console.warn('Failed to re-add favorite on server:', err);
              }
            })();
            toast.success(`${event.name} re-added to favorites!`, {
              duration: 3000,
              description: 'You can view it in the Favorites page.',
            });
          },
        },
      });
    } else {
      favs.push(event);
      this._favorites.set(favs);
      localStorage.setItem('favorites', JSON.stringify(favs));
      // Post to backend to persist
      (async () => {
        try {
          await fetch('/api/favorites', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: event.id,
              name: event.name,
              image: event.image,
              date: event.date,
              venue: event.venue,
              genre: event.genre,
            }),
          });
        } catch (err) {
          console.warn('Failed to save favorite on server:', err);
        }
      })();
      toast.success(`${event.name} added to favorites!`, {
        duration: 3000,
        description: 'You can view it in the Favorites page.',
      });
    }
  }

  isFavorite(id: string) {
    return this._favorites().some((f) => f.id === id);
  }
}
