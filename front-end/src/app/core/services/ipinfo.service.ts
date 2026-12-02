import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class IpinfoService {
  async getLatLng(): Promise<{ lat: number; lng: number } | null> {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 6000 })
        );
        return { lat: pos.coords.latitude, lng: pos.coords.longitude };
      } catch {
        // Fall through to IP-based lookup below
      }
    }

    try {
      const res = await fetch('https://ipinfo.io/json');
      const data = (await res.json()) as { loc?: string };
      if (!data?.loc) return null;
      const [lat, lng] = data.loc.split(',').map(Number);
      return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
    } catch {
      return null;
    }
  }
}
