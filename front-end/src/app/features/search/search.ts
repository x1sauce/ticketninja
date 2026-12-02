import { Component, signal, computed, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { IpinfoService } from '../../core/services/ipinfo.service';
import { GeocodeService } from '../../core/services/geocode.service';
import { EventsService } from '../../core/services/events.service';
import type { EventRow } from '../../core/models/event.models';
import { ResultsTableComponent } from '../results/results-table';

// Ticketmaster groups Arts and Theatre together. Use a single display label
// "Arts & Theater" in the UI but map it to the backend key "Arts & Theatre" when sending.
type Category = 'All' | 'Music' | 'Sports' | 'Arts & Theater' | 'Film' | 'Miscellaneous';

@Component({
  standalone: true,
  selector: 'app-search',
  imports: [CommonModule, ReactiveFormsModule, ResultsTableComponent],
  templateUrl: './search.html',
  styleUrls: ['./search.scss'],
})
export class SearchComponent implements OnInit {
  form;
  categories: Category[] = ['All', 'Music', 'Sports', 'Arts & Theater', 'Film', 'Miscellaneous'];

  // category dropdown control
  categoryOpen = signal(false);

  submitted = false;
  loading = signal(false);
  loadingSuggest = false;
  errorMsg = signal<string | null>(null);
  results = signal<EventRow[] | null>(null);

  // Autocomplete
  suggestions = signal<string[]>([]);
  showSuggestions = false;
  activeIndex = 0;
  mouseInside = false;

  // helper for category dropdown
  toggleCategory(state?: boolean) {
    this.categoryOpen.update((v) => (state === undefined ? !v : state));
  }

  closeCategory() {
    this.categoryOpen.set(false);
  }

  selectCategory(c: Category | string) {
    // use mousedown in template so this runs before blur
    this.form.controls['category'].setValue(c);
    this.closeCategory();
  }

  showLocation = computed(() => !this.form.value.autoDetect);

  constructor(
    private fb: FormBuilder,
    private ipinfo: IpinfoService,
    private geocode: GeocodeService,
    private events: EventsService
  ) {
    this.form = this.fb.group(
      {
        keyword: ['', Validators.required],
        category: ['All'],
        location: ['', Validators.required],
        autoDetect: [false],
        distance: [
          '10',
          [Validators.required, Validators.pattern(/^\d+(\.\d+)?$/), Validators.max(100)],
        ],
      },
      { updateOn: 'change' }
    );

    // Auto-detect toggle logic
    this.form.get('autoDetect')!.valueChanges.subscribe((isAuto) => {
      const locationCtrl = this.form.get('location');
      if (isAuto) {
        locationCtrl!.setValue('');
        locationCtrl!.disable();
      } else {
        locationCtrl!.enable();
      }
    });
  }

  ngOnInit() {
    // Only rehydrate previous search state when explicitly marked to restore
    // (i.e. user navigated from Results -> Details and then Back). This prevents
    // the Search button or direct navigation from showing prior results.
    try {
      const navState = (window.history && (window.history as any).state) || {};
      // If opened from favorites, clear any saved search state so Favorites -> Details -> Back
      // shows an empty search as intended.
      if (navState?.from === 'favorites') {
        sessionStorage.removeItem('ticketninja.searchState');
        sessionStorage.removeItem('ticketninja.restoreOnSearch');
      } else {
        const shouldRestore = sessionStorage.getItem('ticketninja.restoreOnSearch') === '1';
        if (shouldRestore) {
          const raw = sessionStorage.getItem('ticketninja.searchState');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.form) {
              const f = parsed.form;
              this.form.patchValue({
                keyword: f.keyword ?? '',
                category: f.category ?? 'All',
                location: f.location ?? '',
                autoDetect: f.autoDetect ?? false,
                distance: f.distance ?? '10',
              });
            }
            if (parsed?.results) {
              this.results.set(parsed.results as EventRow[]);
              // restore scroll a tick later so DOM is ready
              setTimeout(() => {
                const y = parsed.scrollY || 0;
                try {
                  window.scrollTo(0, y);
                } catch {}
              }, 50);
            }
          }
          // clear the restore flag so we don't auto-restore later
          sessionStorage.removeItem('ticketninja.restoreOnSearch');
        } else {
          // not restoring — ensure results area is empty
          this.results.set(null);
        }
      }
    } catch (e) {
      // ignore
    }

    if (this.form.get('autoDetect')?.value) {
      this.form.get('location')?.disable();
    }
  }

  /* =======================================================
   * AUTOCOMPLETE HANDLERS
   * ======================================================= */
  private resetActive() {
    this.activeIndex = 0;
  }

  async onKeywordInput() {
    const keyword = this.form.get('keyword')?.value?.trim() || '';
    if (!keyword) {
      this.suggestions.set([]);
      this.loadingSuggest = false;
      return;
    }

    clearTimeout((this as any)._kwTimer);
    (this as any)._kwTimer = setTimeout(async () => {
      this.loadingSuggest = true;
      try {
        const data = await this.events.getSuggestions(keyword);

        // Always include user input as first option
        const withTyped = [
          keyword,
          ...data.filter((d) => d.toLowerCase() !== keyword.toLowerCase()),
        ];

        this.suggestions.set(withTyped);
        this.resetActive();
      } catch {
        this.suggestions.set([keyword]);
      } finally {
        this.loadingSuggest = false;
      }
    }, 300);
  }

  onKeyDown(event: KeyboardEvent) {
    if (!this.suggestions()?.length) return;
    const last = this.suggestions().length - 1;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.activeIndex = this.activeIndex >= last ? 0 : this.activeIndex + 1;
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.activeIndex = this.activeIndex <= 0 ? last : this.activeIndex - 1;
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const chosen = this.suggestions()[this.activeIndex];
      if (chosen) this.selectSuggestion(chosen);
    }
  }

  setActiveIndex(i: number) {
    this.activeIndex = i;
  }

  selectSuggestion(s: string) {
    this.form.get('keyword')?.setValue(s);
    this.suggestions.set([]);
    this.showSuggestions = false;
    this.activeIndex = 0;
  }

  toggleDropdown(state?: boolean) {
    // if user clicks inside input, show placeholder dropdown
    this.showSuggestions = state ?? !this.showSuggestions;
    if (this.showSuggestions && !this.suggestions().length) {
      this.suggestions.set([]); // empty list → placeholder “Start typing…”
    }
  }

  hideSuggestions() {
    setTimeout(() => {
      this.showSuggestions = false;
    }, 150);
  }

  clearKeyword() {
    this.form.get('keyword')?.setValue('');
    this.suggestions.set([]);
    this.showSuggestions = false;
  }

  /* =======================================================
   * SEARCH & CLEAR
   * ======================================================= */
  async onSearch(): Promise<void> {
    this.submitted = true;
    this.errorMsg.set(null);
    this.results.set([]);
    this.loading.set(true);

    Object.values(this.form.controls).forEach((ctrl) => ctrl.markAsTouched());
    if (this.form.invalid) {
      this.loading.set(false);
      // this.errorMsg.set('Please fill all required fields correctly.');
      return;
    }

    try {
      const { keyword, category, distance, autoDetect, location } = this.form.value;

      let latLng: { lat: number; lng: number } | null = null;

      if (autoDetect) {
        latLng = await this.ipinfo.getLatLng();
      } else {
        latLng = await this.geocode.geocode(location ?? '');
      }

      if (!latLng) throw new Error('Could not resolve location.');

      // Ticketmaster expects the category key "Arts & Theatre" (British spelling).
      // Our UI displays "Arts & Theater" — translate before sending.
      const categoryForApi = (
        category === 'Arts & Theater' ? 'Arts & Theatre' : category
      ) as string;

      const rows = await this.events.search({
        keyword: keyword!.trim(),
        category: (categoryForApi ?? 'All') as string,
        distance: Number(distance || 10),
        lat: latLng.lat,
        lng: latLng.lng,
      });

      if (!rows?.length) {
        this.errorMsg.set('Nothing found. \nUpdate the query to find events near you');
      } else {
        this.results.set(rows);

        // persist search state so Details -> Back can restore results, form and scroll
        try {
          const formState = {
            keyword: this.form.value.keyword,
            category: this.form.value.category,
            location: this.form.value.location,
            autoDetect: this.form.value.autoDetect,
            distance: this.form.value.distance,
          };
          const save = { form: formState, results: rows, scrollY: 0 };
          sessionStorage.setItem('ticketninja.searchState', JSON.stringify(save));
        } catch (e) {
          // ignore storage errors
        }
      }
    } catch (err: any) {
      this.errorMsg.set(err?.message || 'Search failed, please try again.');
    } finally {
      this.loading.set(false);
    }
  }

  onClear() {
    this.form.reset({
      keyword: '',
      distance: '10',
      category: 'All',
      autoDetect: false,
      location: '',
    });
    this.results.set(null);
    this.errorMsg.set(null);
    this.suggestions.set([]);
  }

  distanceInvalid() {
    const ctrl = this.form.controls['distance'];
    return !!ctrl && ctrl.invalid && ctrl.touched;
  }
}
