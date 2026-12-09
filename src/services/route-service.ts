import { findPlaceById, USER_LOCATION, type Place } from '@/data/places';
import {
  ApiError,
  ApiService,
  type ActivityEstimate,
  type BodyProfile,
  type CalorieMethod,
  type LatLng,
  type TerrainResult,
  type WalkEstimate,
} from '@/services/ApiService';
export type RouteStepKind = 'straight' | 'turn-right' | 'arrive';

export type RouteStep = {
  id: string;
  kind: RouteStepKind;
  instruction: string;
  distanceMeters: number;
};

export type RouteResult = {
  placeId: string;
  destinationName: string;
  address: string;
  distanceMeters: number;
  /** Estimasi berjalan kaki, dalam menit. */
  minutes: number;
  caloriesKcal?: number;
  /** Jalan santai, lari pelan, lari sedang. Kosong untuk rute contoh. */
  activities: ActivityEstimate[];
  calorieMethod: CalorieMethod;
  /** Garis rute dari OSRM (GeoJSON, [lng, lat]). Kosong untuk rute contoh. */
  geometry: number[][];
  steps: RouteStep[];
};

export type Terrain = TerrainResult['terrain'];

/** Tujuan rute: tempat dari daftar, atau titik bebas yang diketuk di peta. */
export type RouteDestination = {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
};

/** id rute untuk titik bebas: /rute/titik?lat=…&lng=… */
export const CUSTOM_DESTINATION_ID = 'titik';

export function placeDestination(place: Place): RouteDestination {
  return { id: place.id, name: place.name, address: place.address, lat: place.lat, lng: place.lng };
}

/** Nama tujuan untuk titik bebas yang tidak punya nama. */
export const CUSTOM_DESTINATION_NAME = 'titik pilihanmu';

/** Titik bebas di peta. `name` diisi bila titiknya tempat bernama (mis. tempat wisata Salma). */
export function customDestination(lat: number, lng: number, name?: string): RouteDestination {
  return {
    id: CUSTOM_DESTINATION_ID,
    name: name || CUSTOM_DESTINATION_NAME,
    address: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
    lat,
    lng,
  };
}

/** Membaca tujuan dari parameter layar rute. null bila tidak dikenal atau koordinatnya rusak. */
export function destinationFromParams(
  id: string | undefined,
  lat?: string,
  lng?: string,
  name?: string,
): RouteDestination | null {
  if (id === CUSTOM_DESTINATION_ID) {
    const latitude = Number(lat);
    const longitude = Number(lng);
    const valid =
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      Math.abs(latitude) <= 90 &&
      Math.abs(longitude) <= 180;
    return valid ? customDestination(latitude, longitude, name) : null;
  }
  const place = id ? findPlaceById(id) : undefined;
  return place ? placeDestination(place) : null;
}

export class RouteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RouteError';
  }
}

/** Lama "mencari rute" di prototipe (Figma 5a: otomatis 2,4 detik). */
export const ROUTE_DELAY_MS = 2400;

const WALKING_METERS_PER_MINUTE = 80;
/** Jalan kaki biasanya lebih panjang daripada garis lurus. */
const DETOUR_FACTOR = 1.7;
/** Tempat ini sengaja selalu gagal supaya layar "rute gagal" (Figma 5c) bisa dicoba. */
export const FAILING_PLACE_ID = 'klinik-sehat-citarum';

const roundTo50 = (meters: number) => Math.max(50, Math.round(meters / 50) * 50);

/** Menyusun rute contoh dari data tempat (fungsi murni, tanpa jaringan). */
export function buildRoute(place: Place): RouteResult {
  const total = roundTo50(place.distanceMeters * DETOUR_FACTOR);
  const first = roundTo50(total * 0.36);
  const second = roundTo50(total * 0.5);
  const last = Math.max(50, total - first - second);

  const districtStreet = `Jl. ${place.district.split(',')[0]}`;
  const destinationStreet = place.address.split(',')[0];

  return {
    placeId: place.id,
    destinationName: place.name,
    address: place.address,
    distanceMeters: total,
    minutes: Math.max(1, Math.round(total / WALKING_METERS_PER_MINUTE)),
    activities: [],
    calorieMethod: 'standard',
    geometry: [],
    steps: [
      {
        id: 'straight',
        kind: 'straight',
        instruction: `Lurus di ${districtStreet}`,
        distanceMeters: first,
      },
      {
        id: 'turn',
        kind: 'turn-right',
        instruction: `Belok kanan ke ${destinationStreet}`,
        distanceMeters: second,
      },
      {
        id: 'arrive',
        kind: 'arrive',
        instruction: `${place.name} di sebelah kirimu`,
        distanceMeters: last,
      },
    ],
  };
}

type FetchRouteOptions = {
  /** Titik awal rute (GPS atau pilihan manual). Bawaan: Cihapit. */
  origin?: LatLng;
  signal?: AbortSignal;
  /** Berat pengguna untuk menghitung kalori. */
  weightKg?: number;
  /** Data tubuh opsional dari profil; null = estimasi umum. */
  body?: BodyProfile | null;
};

const DEFAULT_WEIGHT_KG = 65;

/** Rute kosong untuk titik bebas: tidak ada teks langkah contoh. */
function emptyRoute(destination: RouteDestination): RouteResult {
  return {
    placeId: destination.id,
    destinationName: destination.name,
    address: destination.address,
    distanceMeters: 0,
    minutes: 0,
    activities: [],
    calorieMethod: 'standard',
    geometry: [],
    steps: [],
  };
}

/** Memakai angka asli dari API, sementara teks langkah tetap dari rute contoh. */
function withApiEstimate(base: RouteResult, estimate: WalkEstimate): RouteResult {
  const scale = base.distanceMeters > 0 ? estimate.distanceM / base.distanceMeters : 1;
  return {
    ...base,
    distanceMeters: estimate.distanceM,
    minutes: estimate.durationMin,
    caloriesKcal: estimate.estimatedCaloriesKcal,
    activities: estimate.activities,
    calorieMethod: estimate.calorieMethod,
    geometry: estimate.route.geometry.coordinates,
    steps: base.steps.map((step) => ({
      ...step,
      distanceMeters: roundTo50(step.distanceMeters * scale),
    })),
  };
}

/** Mengambil rute jalan kaki dari core service FullyFilled (POST /walk-plans/estimate). */
export async function fetchRoute(
  destination: RouteDestination,
  { origin = USER_LOCATION, signal, weightKg = DEFAULT_WEIGHT_KG, body }: FetchRouteOptions = {},
): Promise<RouteResult> {
  if (destination.id === FAILING_PLACE_ID) throw new RouteError('Layanan rute tidak merespons.');
  const place = findPlaceById(destination.id);

  try {
    const estimate = await ApiService.estimateWalk(
      {
        origin,
        destination: { lat: destination.lat, lng: destination.lng },
        weightKg,
        body: body ?? undefined,
      },
      signal,
    );
    return withApiEstimate(place ? buildRoute(place) : emptyRoute(destination), estimate);
  } catch (error) {
    if (signal?.aborted) throw error;
    if (error instanceof ApiError) throw new RouteError(error.message);
    throw error;
  }
}

/** Penilaian trek dari POST /walk-plans/terrain. null untuk tempat yang sengaja dibuat gagal. */
export async function fetchTerrain(
  destination: RouteDestination,
  origin: LatLng,
  signal?: AbortSignal,
): Promise<Terrain | null> {
  if (destination.id === FAILING_PLACE_ID) return null;
  const result = await ApiService.terrain(
    origin,
    { lat: destination.lat, lng: destination.lng },
    signal,
  );
  return result.terrain;
}