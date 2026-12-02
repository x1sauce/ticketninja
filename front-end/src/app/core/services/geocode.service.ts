import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class GeocodeService {
  async geocode(address: string): Promise<{ lat: number; lng: number } | null> {
    if (!address.trim()) return null;
    const res = await fetch(
      `${environment.apiBaseUrl}/geocode?address=${encodeURIComponent(address)}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (typeof data?.lat !== 'number' || typeof data?.lng !== 'number') return null;
    return { lat: data.lat, lng: data.lng };
  }
}
