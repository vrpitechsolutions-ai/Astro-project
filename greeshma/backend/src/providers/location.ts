import { envConfig } from '../config/env.config';

export interface ResolvedLocation {
  latitude: number;
  longitude: number;
  timezone: number;
  formattedAddress?: string;
}

export interface LocationProviderAdapter {
  resolve(place: string): Promise<ResolvedLocation>;
}

const googleProvider: LocationProviderAdapter = {
  async resolve(place) {
    if (!envConfig.googleMapsApiKey) throw new Error('Google Maps API key is not configured');
    const geocodeResponse = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(place)}&key=${encodeURIComponent(envConfig.googleMapsApiKey)}`);
    if (!geocodeResponse.ok) throw new Error(`Google geocoding failed with status ${geocodeResponse.status}`);
    const geocode = await geocodeResponse.json() as { status?: string; results?: Array<{ formatted_address?: string; geometry?: { location?: { lat?: number; lng?: number } } }> };
    const location = geocode.results?.[0]?.geometry?.location;
    if (geocode.status !== 'OK' || !location?.lat || !location?.lng) throw new Error('Birth place could not be resolved');
    const timestamp = Math.floor(Date.now() / 1000);
    const timezoneResponse = await fetch(`https://maps.googleapis.com/maps/api/timezone/json?location=${location.lat},${location.lng}&timestamp=${timestamp}&key=${encodeURIComponent(envConfig.googleMapsApiKey)}`);
    if (!timezoneResponse.ok) throw new Error(`Google timezone failed with status ${timezoneResponse.status}`);
    const timezone = await timezoneResponse.json() as { status?: string; rawOffset?: number; dstOffset?: number };
    if (timezone.status !== 'OK') throw new Error('Birth place timezone could not be resolved');
    return {
      latitude: location.lat,
      longitude: location.lng,
      timezone: ((timezone.rawOffset || 0) + (timezone.dstOffset || 0)) / 3600,
      formattedAddress: geocode.results?.[0]?.formatted_address,
    };
  },
};

const mockProvider: LocationProviderAdapter = {
  async resolve() {
    throw new Error('Location provider is not configured');
  },
};

export const locationProvider: LocationProviderAdapter =
  envConfig.locationProvider === 'google' ? googleProvider : mockProvider;
