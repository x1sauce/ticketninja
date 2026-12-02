import { Component, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FavoritesService } from '../../core/services/favorites.service';

@Component({
  standalone: true,
  selector: 'app-favorites',
  imports: [CommonModule],
  templateUrl: './favorites.html',
  styleUrls: ['./favorites.scss'],
})
export class FavoritesComponent {
  private favoritesService = inject(FavoritesService);
  private router = inject(Router);

  // Local plain array that the template binds to.
  // We keep this in sync with the service signal via an effect().
  private _favoritesArr: any[] = [];
  get favorites() {
    return this._favoritesArr; // template uses a plain array -> favorites.length works
  }

  // Wire the service signal to the local array reactively.
  // When the signal changes, this assignment runs and Angular marks the view to update.
  private _sync = effect(() => {
    this._favoritesArr = this.favoritesService.favorites();
  });

  ngOnInit() {
    // Safe debug logs (guard against empty array)
    console.log('[DEBUG] Favorites loaded:', this.favorites);
    if (this.favorites.length) {
      console.log('[DEBUG] First favorite genre:', this.favorites[0].genre);
    }
  }

  openDetails(id: string) {
    this.router.navigate(['/event', id], { state: { from: 'favorites' } });
  }

  toggleFavorite(e: any) {
    // Support both shapes: items from results (imageUrl/dateLocal) and from favorites (image/date)
    this.favoritesService.toggleFavorite({
      id: e.id,
      name: e.name,
      image: e.imageUrl ?? e.image,
      date: e.dateLocal ?? e.date,
      venue: e.venue,
      genre: e.genre,
    });
  }

  isFavorite(id: string) {
    return this.favoritesService.isFavorite(id);
  }

  removeFavorite(id: string) {
    const next = this.favoritesService.favorites().filter((f) => f.id !== id);
    localStorage.setItem('favorites', JSON.stringify(next));
    // Update the service signal so the effect re-syncs and the UI updates
    (this.favoritesService as any)['_favorites'].set(next);
  }
}

// import { Component, inject } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { Router } from '@angular/router';
// import { FavoritesService } from '../../core/services/favorites.service';

// @Component({
//   standalone: true,
//   selector: 'app-favorites',
//   imports: [CommonModule],
//   templateUrl: './favorites.html',
//   styleUrls: ['./favorites.scss'],
// })
// export class FavoritesComponent {
//   favoritesService = inject(FavoritesService);
//   router = inject(Router);

//   ngOnInit() {
//     console.log('[DEBUG] Favorites loaded:', this.favorites);
//     console.log('[DEBUG] Favorites genre loaded:', this.favorites[0].genre);
//   }
//   // ✅ now uses the service signal
//   get favorites() {
//     return this.favoritesService.favorites();
//   }

//   openDetails(id: string) {
//     this.router.navigate(['/event', id], { state: { from: 'favorites' } });
//   }

//   toggleFavorite(e: any) {
//     // Support both shapes: items coming from results (imageUrl/dateLocal)
//     // and items coming from favorites (image/date).
//     this.favoritesService.toggleFavorite({
//       id: e.id,
//       name: e.name,
//       image: e.imageUrl ?? e.image,
//       date: e.dateLocal ?? e.date,
//       venue: e.venue,
//       genre: e.genre,
//     });
//   }

//   isFavorite(id: string) {
//     return this.favoritesService.isFavorite(id);
//   }

//   removeFavorite(id: string) {
//     const favs = this.favoritesService.favorites().filter((f) => f.id !== id);
//     localStorage.setItem('favorites', JSON.stringify(favs));
//     this.favoritesService['_favorites'].set(favs);
//   }
// }
