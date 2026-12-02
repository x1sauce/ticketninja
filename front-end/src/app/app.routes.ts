// import { Routes } from '@angular/router';
// import { SearchComponent } from './features/search/search';
// // import { FavoritesComponent } from './features/favorites/favorites';
// import { EventDetailsComponent } from './features/details/event-details';

// export const routes: Routes = [
//   // { path: '', redirectTo: 'search', pathMatch: 'full' },
//   // { path: 'search', component: SearchComponent },
//   { path: '', component: SearchComponent },
//   //   { path: 'favorites', component: FavoritesComponent },
//   { path: 'event/:id', component: EventDetailsComponent },
//   { path: '**', redirectTo: '' },
// ];
import { Routes } from '@angular/router';
import { SearchComponent } from './features/search/search';
import { EventDetailsComponent } from './features/details/event-details';
import { FavoritesComponent } from './features/favorites/favorites';

export const routes: Routes = [
  { path: '', redirectTo: 'search', pathMatch: 'full' },
  { path: 'search', component: SearchComponent },
  { path: 'event/:id', component: EventDetailsComponent },
  { path: 'favorites', component: FavoritesComponent },
  { path: '**', redirectTo: 'search' },
];
