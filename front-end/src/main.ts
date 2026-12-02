// import { bootstrapApplication } from '@angular/platform-browser';
// import { provideHttpClient } from '@angular/common/http';
// import { Routes, provideRouter } from '@angular/router';
// import { SearchComponent } from './app/features/search/search';
// import { routes } from './app/app.routes';
// import 'bootstrap/dist/js/bootstrap.bundle.min.js';

// bootstrapApplication(SearchComponent, {
//   providers: [provideHttpClient(), provideRouter(routes)],
// }).catch((err) => console.error(err));

import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { App } from './app/app';
import { routes } from './app/app.routes';
// import 'bootstrap/dist/js/bootstrap.bundle.min.js';

bootstrapApplication(App, {
  providers: [provideRouter(routes)],
}).catch((err) => console.error(err));
