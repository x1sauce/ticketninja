import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import type { EventRow, EventDetails } from '../models/event.models';

export interface SearchParams {
  keyword: string;
  distance?: number; // miles, default 10
  category?: string; // "Default" | "Music" | ...
  lat: number;
  lng: number;
}

@Injectable({ providedIn: 'root' })
export class EventsService {
  async search(params: SearchParams): Promise<EventRow[]> {
    const q = new URLSearchParams({
      keyword: params.keyword,
      distance: String(params.distance ?? 10),
      category: params.category ?? 'Default',
      lat: String(params.lat),
      lng: String(params.lng),
    });
    const res = await fetch(`${environment.apiBaseUrl}/search?${q.toString()}`);
    if (!res.ok) throw new Error('Search failed');
    return (await res.json()) as EventRow[];
  }
  // async getEventDetails(id: string): Promise<EventDetails> {
  //   const res = await fetch(`${environment.apiBaseUrl}/event/${id}`);
  //   if (!res.ok) throw new Error('Failed to fetch event details');
  //   return (await res.json()) as EventDetails;
  // }
  async getEventDetails(id: string): Promise<any> {
    const res = await fetch(`${environment.apiBaseUrl}/event/${id}`);
    if (!res.ok) throw new Error('Event details failed');
    return await res.json();
  }

  async getVenue(name: string) {
    const res = await fetch(`${environment.apiBaseUrl}/venue?name=${encodeURIComponent(name)}`);
    if (!res.ok) throw new Error('Failed to fetch venue info');
    return await res.json();
  }

  async getSuggestions(keyword: string): Promise<string[]> {
    if (!keyword.trim()) return [];
    const res = await fetch(
      `${environment.apiBaseUrl}/suggest?keyword=${encodeURIComponent(keyword)}`
    );
    if (!res.ok) throw new Error('Suggest API failed');
    return (await res.json()) as string[];
  }
}
