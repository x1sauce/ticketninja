import { Component, signal, inject } from '@angular/core';
import { RouterOutlet, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { NgxSonnerToaster } from 'ngx-sonner';

@Component({
  standalone: true,
  selector: 'app-root',
  imports: [CommonModule, RouterOutlet, RouterLink, NgxSonnerToaster],
  templateUrl: './app.html',
  styleUrls: ['./app.scss'],
})
// export class App {
//   protected readonly title = signal('front-end');
// }
export class App {
  router = inject(Router);
  protected readonly title = signal('front-end');
  mobileOpen = false;

  constructor() {
    console.log('[Router] routes loaded:', this.router.config);
  }

  // Clear any saved search restore state and navigate to the search page.
  // This ensures the header Search always starts a fresh search form.
  onHeaderSearch(): void {
    try {
      sessionStorage.removeItem('ticketninja.restoreOnSearch');
      sessionStorage.removeItem('ticketninja.searchState');
    } catch (e) {
      // ignore sessionStorage errors (e.g., SSR or private mode)
      console.warn('Could not clear search restore state', e);
    }
    this.router.navigate(['/search']);
  }
}
