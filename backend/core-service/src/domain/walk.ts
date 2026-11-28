export type LatLng = { lat: number; lng: number };

export type RouteResult = {
  distanceM: number;
  geometry: { type: "LineString"; coordinates: number[][] };
};

// Kontrak "penyedia rute". Domain hanya kenal ini, tidak kenal OSRM.
export interface RouteProvider {
  walkingRoute(origin: LatLng, destination: LatLng): Promise<RouteResult | null>;
}

export const MIN_DISTANCE_M = 200;
export const MAX_DISTANCE_M = 15000;