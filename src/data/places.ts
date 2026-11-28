export type PlaceCategory = 'Gym' | 'Taman' | 'Faskes';

export type Place = {
  id: string;
  name: string;
  category: PlaceCategory;
  /** Kecamatan dan kota, mis. "Cihapit, Bandung Wetan". */
  district: string;
  address: string;
  /** Jarak garis lurus dari lokasi pengguna, dalam meter. */
  distanceMeters: number;
  lat: number;
  lng: number;
};

export const SEARCH_RADIUS_KM = 2;
export const DEFAULT_LOCATION_LABEL = 'Dekat Cihapit, Bandung';
/** Lokasi pengguna sementara (perkiraan sekitar Cihapit) sampai memakai GPS. */
export const USER_LOCATION = { lat: -6.9036, lng: 107.6265 };

/**
 * Data contoh (mock) sampai terhubung ke layanan tempat sungguhan.
 * Gym sengaja kosong supaya layar "hasil kosong" (Figma 4b) bisa dicoba.
 */
export const PLACES: readonly Place[] = [
  {
    id: 'taman-lansia',
    name: 'Taman Lansia',
    category: 'Taman',
    district: 'Cihapit, Bandung Wetan',
    address: 'Jl. Cisangkuy, Cihapit, Bandung Wetan',
    distanceMeters: 650,
    lat: -6.9022,
    lng: 107.6213,
  },
  {
    id: 'taman-pustaka-bunga',
    name: 'Taman Pustaka Bunga',
    category: 'Taman',
    district: 'Citarum, Bandung Wetan',
    address: 'Jl. Taman Pustaka, Citarum, Bandung Wetan',
    distanceMeters: 1100,
    lat: -6.9101,
    lng: 107.6283,
  },
  {
    id: 'taman-cikapayang',
    name: 'Taman Cikapayang',
    category: 'Taman',
    district: 'Lebakgede, Coblong',
    address: 'Jl. Cikapayang, Lebakgede, Coblong',
    distanceMeters: 1800,
    lat: -6.8986,
    lng: 107.6127,
  },
  {
    id: 'puskesmas-cihapit',
    name: 'Puskesmas Cihapit',
    category: 'Faskes',
    district: 'Cihapit, Bandung Wetan',
    address: 'Jl. Cihapit, Cihapit, Bandung Wetan',
    distanceMeters: 900,
    lat: -6.9045,
    lng: 107.6250,
  },
  {
    id: 'klinik-sehat-citarum',
    name: 'Klinik Sehat Citarum',
    category: 'Faskes',
    district: 'Citarum, Bandung Wetan',
    address: 'Jl. Citarum, Citarum, Bandung Wetan',
    distanceMeters: 1500,
    lat: -6.9070,
    lng: 107.6220,
  },
];

export function findPlaceById(id: string): Place | undefined {
  return PLACES.find((place) => place.id === id);
}

type Coordinate = { lat: number; lng: number };

const EARTH_RADIUS_M = 6_371_000;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Jarak garis lurus di permukaan bumi antara dua titik, dalam meter (rumus haversine). */
export function distanceBetweenM(a: Coordinate, b: Coordinate): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/**
 * Tempat satu kategori dalam radius tertentu dari `origin`, terdekat lebih dulu.
 * `distanceMeters` di hasil dihitung ulang dari `origin` (garis lurus).
 */
export function searchPlaces(
  category: PlaceCategory,
  radiusKm = SEARCH_RADIUS_KM,
  origin: Coordinate = USER_LOCATION,
): Place[] {
  return PLACES.filter((place) => place.category === category)
    .map((place) => ({ ...place, distanceMeters: Math.round(distanceBetweenM(origin, place)) }))
    .filter((place) => place.distanceMeters <= radiusKm * 1000)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);
}

/** 650 -> "650 m", 1100 -> "1,1 km" (format Indonesia). */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  const km = Math.round(meters / 100) / 10;
  return `${String(km).replace('.', ',')} km`;
}
