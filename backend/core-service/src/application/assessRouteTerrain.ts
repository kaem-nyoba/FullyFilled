import { DomainError } from "../domain/errors";
import { assessTerrain, pickPoints, type ElevationProvider } from "../domain/terrain";
import { MAX_DISTANCE_M, MIN_DISTANCE_M, type LatLng, type RouteProvider } from "../domain/walk";

export type TerrainInput = { origin: LatLng; destination: LatLng };

export async function assessRouteTerrain(routes: RouteProvider, elevation: ElevationProvider, input: TerrainInput) {
  const route = await routes.walkingRoute(input.origin, input.destination);
  if (!route || route.distanceM < MIN_DISTANCE_M || route.distanceM > MAX_DISTANCE_M) {
    throw new DomainError("ROUTE_NOT_FOUND", "Rute jalan kaki ke tujuan ini tidak tersedia.");
  }

  // GeoJSON memakai urutan [lng, lat]; ubah ke LatLng milik kita.
  const points = route.geometry.coordinates.map(([lng, lat]) => ({ lat, lng }));
  const heights = await elevation.elevations(pickPoints(points));
  const distanceM = Math.round(route.distanceM);

  return {
    distanceM,
    terrain: { ...assessTerrain(heights, distanceM), source: "open-meteo" },
  };
}