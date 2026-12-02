import { Component, signal, inject } from '@angular/core';
import { ActivatedRoute, RouterModule, Router } from '@angular/router';
import { CommonModule, Location } from '@angular/common';
import { EventsService } from '../../core/services/events.service';
import { FavoritesService } from '../../core/services/favorites.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  standalone: true,
  selector: 'app-event-details',
  imports: [CommonModule, RouterModule],
  templateUrl: './event-details.html',
  styleUrls: ['./event-details.scss'],
})
export class EventDetailsComponent {
  private route = inject(ActivatedRoute);
  private events = inject(EventsService);
  private router = inject(Router);
  private location = inject(Location);
  private sanitizer = inject(DomSanitizer);
  private favoritesService = inject(FavoritesService);

  event = signal<any | null>(null);
  spotify = signal<any | null>(null);
  loadingArtist = signal(false);
  loading = signal(true);
  activeTab = signal<'info' | 'artists' | 'venue'>('info');
  favorites = signal<Set<string>>(new Set());
  isMusic = signal(false);
  venue = signal<any | null>(null);
  safeMapUrl = signal<SafeResourceUrl | null>(null);

  encodeURIComponent = encodeURIComponent;

  async ngOnInit() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const saved = localStorage.getItem('favorites');
    if (saved) this.favorites.set(new Set(JSON.parse(saved)));

    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;

    try {
      this.loading.set(true);
      const data = await this.events.getEventDetails(id);

      const artists = (data.artists || [])
        .map((a: any) => a.name)
        .filter((name: string, i: number, arr: string[]) => !!name && arr.indexOf(name) === i)
        .join(', ');

      const isMusicEvent =
        (data.genre || '').toLowerCase().includes('music') ||
        (data.segment || '').toLowerCase().includes('music');

      this.event.set({
        ...data,
        artists: artists || 'N/A',
      });
      this.isMusic.set(isMusicEvent);

      await this.loadVenue();

      if (isMusicEvent && data.artists?.length) {
        await this.loadSpotifyArtist(data.artists[0].name);
      }
    } catch (err) {
      console.error('[ERROR] Failed to load event details:', err);
    } finally {
      this.loading.set(false);
    }
  }

  async loadSpotifyArtist(artistName: string) {
    this.loadingArtist.set(true);
    try {
      const res = await fetch(
        `${(window as any).environment?.apiBaseUrl || '/api'}/artist?name=${encodeURIComponent(
          artistName
        )}`
      );
      const data = await res.json();
      this.spotify.set(data);
    } catch (err) {
      console.error('[ERROR] Failed to fetch Spotify artist:', err);
      this.spotify.set(null);
    } finally {
      this.loadingArtist.set(false);
    }
  }

  goBack() {
    try {
      const navState = (window.history && (window.history as any).state) || {};
      const from = navState?.from || null;

      // 🩶 Coming from Favorites: open fresh search (no previous results)
      if (from === 'favorites') {
        try {
          sessionStorage.removeItem('ticketninja.searchState');
          sessionStorage.removeItem('ticketninja.restoreOnSearch');
        } catch {}
        this.router.navigate(['/search'], { state: { from: 'favorites' } });
        return;
      }

      // 🩶 Default: go back to previous results, restore list, scroll to top
      // Mark that SearchComponent should rehydrate results from sessionStorage
      try {
        sessionStorage.setItem('ticketninja.restoreOnSearch', '1');
      } catch {}

      // Navigate to Search page
      this.router.navigate(['/search']).then(() => {
        // scroll to top immediately after navigation
        setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50);
      });
    } catch (e) {
      // fallback: browser back
      try {
        this.location.back();
        setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50);
      } catch {}
    }
  }

  setTab(tab: 'info' | 'artists' | 'venue') {
    this.activeTab.set(tab);
  }

  openLink(url: string | null) {
    if (url) window.open(url, '_blank');
  }

  // ❤️ FAVORITES
  toggleFavorite(id: string, name: string) {
    const e = this.event();
    if (e) {
      // Prefer the image passed via navigation state (from Results) when available. Never use seatmap.
      const nav = (window && (window as any).history && (window as any).history.state) || {};
      const image = nav.image || (e as any).imageUrl || (e as any).image || '';
      const date = nav.date || e.dateLocal || e.dateTimeFormatted || '';
      const genre = nav.genre || e.genre || 'N/A';

      this.favoritesService.toggleFavorite({
        id: e.id,
        name: e.name,
        image,
        date,
        venue: e.venue,
        genre,
      });
    }
  }

  isFavorite(id: string) {
    return this.favoritesService.isFavorite(id);
  }

  share(platform: 'facebook' | 'twitter') {
    const eventUrl = this.event()?.buyTicketAt;
    const url = encodeURIComponent(eventUrl);
    const text = encodeURIComponent(`Check out ${this.event()?.name} on Ticketmaster!`);
    if (platform === 'facebook') {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, '_blank');
    } else {
      window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank');
    }
  }

  async loadVenue() {
    const name = this.event()?.venue;
    if (!name) return;
    try {
      const res = await fetch(`/api/venue?name=${encodeURIComponent(name)}`);
      const data = await res.json();
      this.venue.set(data);

      if (data?.address) {
        const mapUrl = `https://www.google.com/maps?q=${encodeURIComponent(
          data.address
        )}&output=embed`;
        this.safeMapUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(mapUrl));
      } else {
        this.safeMapUrl.set(null);
      }
    } catch (err) {
      console.error('[ERROR] Failed to load venue:', err);
      this.venue.set(null);
      this.safeMapUrl.set(null);
    }
  }
}
