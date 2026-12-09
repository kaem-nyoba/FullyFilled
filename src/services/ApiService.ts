/** Bawaan: API publik di STB. Untuk menguji backend lokal: EXPO_PUBLIC_API_BASE_URL=http://localhost/api */
const BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'https://inggrisbng2.stei.site/api';
const API_KEY = process.env.EXPO_PUBLIC_FULLYFILLED_API_KEY ?? '';

/** Token JWT pengguna yang sedang masuk. Diatur oleh state aplikasi. */
let authToken: string | null = null;
/** Dipanggil bila server menolak token (kedaluwarsa atau tidak valid). */
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}
const TIMEOUT_MS = 10000;
/** Jeda sebelum mencoba ulang otomatis. */
export const RETRY_DELAY_MS = 600;
/** Kode status sementara yang layak dicoba ulang: terlalu banyak permintaan, atau server sibuk/mati. */
const RETRYABLE_STATUS = new Set([429, 502, 503, 504]);

export type LatLng = { lat: number; lng: number };

export type ActivityType = 'walk' | 'jog' | 'run';
export type CalorieMethod = 'standard' | 'personalized';

/** Data tubuh opsional untuk kalori personal. Dikirim ketiganya atau tidak sama sekali. */
export type BodyProfile = { heightCm: number; ageYears: number; sex: 'male' | 'female' };

export type ActivityEstimate = {
  activity: ActivityType;
  label: string;
  speedKmh: number;
  paceMinPerKm: number;
  durationMin: number;
  caloriesKcal: number;
};

export type WalkEstimate = {
  distanceM: number;
  durationMin: number;
  estimatedCaloriesKcal: number;
  calorieMethod: CalorieMethod;
  activities: ActivityEstimate[];
  route: { provider: 'osrm'; geometry: { type: 'LineString'; coordinates: number[][] } };
};

export type EstimateInput = {
  origin: LatLng;
  destination: LatLng;
  weightKg: number;
  body?: BodyProfile;
};

export type TerrainResult = {
  distanceM: number;
  terrain: {
    level: 'flat' | 'moderate' | 'hilly';
    label: string;
    recommended: boolean;
    elevationGainM: number;
    elevationLossM: number;
    elevationChangePerKm: number;
    source: 'open-meteo';
  };
};

/** Gizi per 100 g dari USDA. null = data tidak tersedia (berbeda dengan 0). */
export type NutrientsPer100g = {
  caloriesKcal: number | null;
  proteinG: number | null;
  fatG: number | null;
  carbsG: number | null;
};

/** Jawaban GET /nutrition (diteruskan apa adanya dari API Intakely kelompok Dani). */
export type NutritionSearchResult = {
  source: 'usda' | 'sample';
  items: { id: string; fdcId?: number; name: string; per100g: NutrientsPer100g }[];
};

/** Tempat wisata di sekitar (API kelompok Salma, lewat backend kita: GET /trails). */
export type TourPlace = {
  id: string;
  name: string;
  /** Kategori dari Salma, mis. "kuliner", "taman", "heritage", "sejarah", "alam", "arsitektur". */
  category: string;
  description: string;
  lat: number;
  lng: number;
  /** Jarak dari titik pencarian, meter. */
  distanceM: number;
  /** Trek tempat lokasi ini berada; sama dengan `Trail.id`. */
  trailId: string;
  trailTitle: string;
  umkmName: string | null;
  promo: string | null;
};

/** Trek wisata jalan kaki yang sudah diukur (API kelompok Salma). */
export type Trail = {
  id: string;
  name: string;
  theme: string;
  description: string;
  city: string;
  distanceM: number;
  durationMin: number;
  steps: number;
  caloriesKcal: number;
  /** "Mudah", "Sedang", "Menantang". */
  difficulty: string;
};

export type TrailsResult = { places: TourPlace[]; trails: Trail[] };

export type AccountUser ={ id: string; name: string; email: string };

export type AuthResponse = { token: string; expiresIn: number; user: AccountUser };

/** Profil di server. null = belum diisi. */
export type ServerProfile = {
  currentKg: number | null;
  goalKg: number | null;
  heightCm: number | null;
  ageYears: number | null;
  sex: 'male' | 'female' | null;
  dailyWalkTargetM: number | null;
};

export type SavedWalkPlan = {
  id: string;
  destinationName: string | null;
  origin: LatLng;
  destination: LatLng;
  distanceM: number;
  activity: ActivityType;
  durationMin: number;
  caloriesKcal: number;
  status: 'planned' | 'completed';
  createdAt: string;
  completedAt: string | null;
};

export type DailyProgress = {
  date: string;
  walkedM: number;
  burnedKcal: number;
  completedWalks: number;
  dailyTargetM: number;
  remainingM: number;
};

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  /** Berapa kali dicoba ulang otomatis untuk gangguan sementara. Bawaan: 1 untuk GET, 0 untuk lainnya. */
  retries?: number;
};

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Gangguan sementara (internet putus, 429, 502/503/504) boleh dicoba ulang; 4xx lain tidak.
 * Timeout tidak diulang otomatis: pengguna sudah menunggu 10 detik, lebih baik langsung diberi tombol "Coba lagi".
 */
function isTransient(error: unknown): boolean {
  return error instanceof ApiError && (error.code === 'NETWORK_ERROR' || RETRYABLE_STATUS.has(error.status));
}

/**
 * Satu request dengan coba ulang otomatis untuk gangguan sementara. Dibatalkan pemanggil
 * (layar ditutup) → berhenti tanpa mengulang. Hanya aman untuk request yang tidak mengubah data,
 * karena itu bawaannya hanya GET.
 */
async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const retries = options.retries ?? (options.method && options.method !== 'GET' ? 0 : 1);
  for (let attempt = 0; ; attempt++) {
    try {
      return await requestOnce<T>(path, options);
    } catch (error) {
      if (attempt >= retries || options.signal?.aborted || !isTransient(error)) throw error;
      await sleep(RETRY_DELAY_MS);
      if (options.signal?.aborted) throw error;
    }
  }
}

async function requestOnce<T>(
  path: string,
  { method = 'GET', body, signal }: RequestOptions = {},
): Promise<T> {
  // Batal kalau terlalu lama ATAU kalau pemanggil membatalkan (misalnya layar ditutup)
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const onCallerAbort = () => controller.abort();
  signal?.addEventListener('abort', onCallerAbort, { once: true });

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': API_KEY,
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error; // dibatalkan pemanggil: teruskan apa adanya
    if (controller.signal.aborted) {
      throw new ApiError(0, 'TIMEOUT', 'Server terlalu lama merespons. Coba lagi sebentar.');
    }
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Tidak bisa terhubung ke server. Cek internetmu, atau server sedang mati.',
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onCallerAbort);
  }

  const data = await res.json().catch(() => null);
  if (!res.ok && !data?.error) {
    // Jawaban bukan dari API kita (mis. Cloudflare 530/502 saat server atau tunnel mati).
    throw new ApiError(
      res.status,
      'SERVER_UNAVAILABLE',
      `Server FullyFilled sedang tidak bisa dihubungi (kode ${res.status}). Coba lagi nanti.`,
    );
  }
  if (!res.ok && res.status === 401 && API_KEY === '' && data?.error?.code === 'UNAUTHORIZED') {
    throw new ApiError(
      401,
      'MISSING_API_KEY',
      'API key aplikasi belum diatur. Isi EXPO_PUBLIC_FULLYFILLED_API_KEY di .env.local.',
    );
  }
  if (!res.ok) {
    // Token ditolak padahal kita sedang masuk: sesi berakhir, minta masuk lagi.
    if (res.status === 401 && authToken && data?.error?.code === 'UNAUTHORIZED') onUnauthorized?.();
    throw new ApiError(
      res.status,
      data?.error?.code ?? 'UNKNOWN_ERROR',
      data?.error?.message ?? 'Terjadi kesalahan, coba lagi.',
    );
  }
  return data as T;
}

export const ApiService = {
  health: (signal?: AbortSignal) =>
    request<{ status: 'ok' | 'degraded'; database: 'ok' | 'down' }>('/health', { signal }),

  estimateWalk: ({ origin, destination, weightKg, body }: EstimateInput, signal?: AbortSignal) =>
    request<WalkEstimate>('/walk-plans/estimate', {
      method: 'POST',
      body: { origin, destination, weightKg, ...body },
      signal,
      retries: 1, // hanya menghitung, tidak mengubah data
    }),

  // --- Akun (JWT) ---
  register: (input: { name: string; email: string; password: string; weightKg?: number }) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: input }),

  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: { email, password } }),

  me: () => request<{ user: AccountUser; profile: ServerProfile }>('/me'),

  updateProfile: (profile: ServerProfile) =>
    request<ServerProfile>('/me/profile', { method: 'PUT', body: profile }),

  // --- Rencana jalan tersimpan (wajib masuk) ---
  createWalkPlan: (input: {
    origin: LatLng;
    destination: LatLng;
    destinationName?: string;
    activity: ActivityType;
  }) => request<SavedWalkPlan>('/walk-plans', { method: 'POST', body: input }),

  /** Rencana yang tersimpan di akun, terbaru lebih dulu (maks. 50 dari server). */
  listWalkPlans: (signal?: AbortSignal) =>
    request<{ items: SavedWalkPlan[] }>('/walk-plans?limit=50', { signal }),

  completeWalkPlan: (id: string) =>
    request<{ walkPlan: SavedWalkPlan; progress: DailyProgress }>(
      `/walk-plans/${encodeURIComponent(id)}/complete`,
      { method: 'PATCH' },
    ),

  progressToday: (signal?: AbortSignal) => request<DailyProgress>('/progress/today', { signal }),

  /** Gizi makanan per 100 g. `query` dalam bahasa Inggris, mis. "tempeh". */
  nutrition: (query: string, signal?: AbortSignal) =>
    request<NutritionSearchResult>(`/nutrition?q=${encodeURIComponent(query)}`, { signal }),

  /** Tempat wisata di sekitar `near` + trek wisata terukur, dari API kelompok Salma. */
  trails: (near: LatLng, radiusM: number, signal?: AbortSignal) => {
    const params = new URLSearchParams({
      lat: near.lat.toFixed(5),
      lng: near.lng.toFixed(5),
      radiusM: String(radiusM),
    });
    return request<TrailsResult>(`/trails?${params}`, { signal });
  },

  terrain: (origin: LatLng, destination: LatLng, signal?: AbortSignal) =>
    request<TerrainResult>('/walk-plans/terrain', {
      method: 'POST',
      body: { origin, destination },
      signal,
      retries: 1, // hanya menghitung, tidak mengubah data
    }),
};