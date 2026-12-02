import { Component, Input, signal, OnChanges, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import type { EventRow } from '../../core/models/event.models';
import { RouterModule } from '@angular/router';
import { FavoritesService } from '../../core/services/favorites.service';

@Component({
  standalone: true,
  selector: 'app-results-table',
  imports: [CommonModule, RouterModule],
  templateUrl: './results-table.html',
  styleUrls: ['./results-table.scss'],
})
export class ResultsTableComponent implements OnChanges {
  private router = inject(Router);
  private favoritesService = inject(FavoritesService);

  @Input() rows: EventRow[] = [];
  sortedRows = signal<EventRow[]>([]);
  favorites = signal<Set<string>>(new Set());

  ngOnInit() {
    // Load favorites from localStorage
    const saved = localStorage.getItem('favorites');
    if (saved) this.favorites.set(new Set(JSON.parse(saved)));
  }

  ngOnChanges() {
    if (this.rows?.length) {
      // Filter out events with unknown category (Ticketmaster returns 'N/A')
      const filtered = this.rows.filter((r) => (r.genre || '').toUpperCase() !== 'N/A');
      // Sort ascending by date/time
      const sorted = [...filtered].sort(
        (a, b) => new Date(a.dateLocal).getTime() - new Date(b.dateLocal).getTime()
      );
      this.sortedRows.set(sorted);
    } else {
      this.sortedRows.set([]);
    }
  }

  toggleFavorite(e: any) {
    this.favoritesService.toggleFavorite({
      id: e.id,
      name: e.name,
      image: e.imageUrl,
      date: e.dateLocal,
      venue: e.venue,
      genre: e.genre,
    });
  }

  isFavorite(id: string) {
    return this.favoritesService.isFavorite(id);
  }

  goToDetails(e: EventRow) {
    try {
      const raw = sessionStorage.getItem('ticketninja.searchState');
      if (raw) {
        const parsed = JSON.parse(raw);
        parsed.scrollY = window.scrollY || window.pageYOffset || 0;
        sessionStorage.setItem('ticketninja.searchState', JSON.stringify(parsed));
        // mark that Search should restore state when we come back from details
        try {
          sessionStorage.setItem('ticketninja.restoreOnSearch', '1');
        } catch {}
      }
    } catch (e) {
      // ignore
    }
    // indicate navigation origin so details page can decide behavior
    // include the event's display image and metadata so Details can reuse them (avoid seatmap)
    try {
      this.router.navigate(['/event', e.id], {
        state: {
          from: 'search',
          image: e.imageUrl,
          genre: e.genre,
          date: e.dateLocal,
          name: e.name,
        },
      });
    } catch (err) {
      this.router.navigate(['/event', e.id], { state: { from: 'search' } });
    }
  }
}
