import { Router } from "express";
import { config } from "../../../config";

// Endpoint sistem: info API (/), cek kesehatan (/health), dan dokumentasi (/docs).
export const systemRouter = Router();

// Dokumentasi API dalam bentuk JSON, sama seperti GET /api/.
const DOCS = {
  name: "FullyFilled API (inggrisbng2)",
  description:
    "FullyFilled membantu pengguna mencapai target berat badan lewat jalan kaki sehat. API ini menghitung rute jalan kaki beserta durasi, pace, dan kalori; menilai apakah rute landai atau berbukit; menampilkan trek wisata (dari API kelompok Salma) dan info gizi makanan (dari API kelompok Dani); serta menyimpan akun, rencana jalan, dan progres harian pengguna.",
  baseUrl: "https://inggrisbng2.stei.site/api",
  auth: "Header X-API-Key di semua endpoint kecuali /health. Endpoint dengan auth 'X-API-Key + Bearer' juga butuh Authorization: Bearer <token> dari /auth/login.",
  error: { error: { code: "KODE_ERROR", message: "Pesan untuk pengguna" } },
  endpoints: [
    {
      method: "GET",
      path: "/health",
      auth: "none",
      description: "Cek service dan database",
      input: null,
      output: { status: "ok", service: "fullyfilled-core", database: "ok", time: "2026-12-07T08:00:00.000Z" },
    },
    {
      method: "POST",
      path: "/walk-plans/estimate",
      auth: "X-API-Key",
      description: "Rute jalan kaki, jarak, durasi, pace, dan kalori untuk jalan santai, lari pelan, lari sedang",
      input: {
        origin: { lat: -6.8915, lng: 107.6098 },
        destination: { lat: -6.9025, lng: 107.6186 },
        weightKg: 68,
        "heightCm, ageYears, sex": "opsional, dikirim ketiganya atau tidak sama sekali",
      },
      output: {
        distanceM: 2258,
        calorieMethod: "standard",
        activities: [
          { activity: "walk", label: "Jalan santai", speedKmh: 4.8, paceMinPerKm: 12.5, durationMin: 28, caloriesKcal: 111 },
        ],
        route: { provider: "osrm", geometry: { type: "LineString", coordinates: [[107.6098, -6.8915]] } },
      },
    },
    {
      method: "POST",
      path: "/walk-plans/terrain",
      auth: "X-API-Key",
      description: "Menilai rute landai, sedang, atau berbukit dari data elevasi",
      input: { origin: { lat: -6.9218, lng: 107.607 }, destination: { lat: -6.9175, lng: 107.6095 } },
      output: {
        distanceM: 845,
        terrain: { level: "flat", label: "Landai", recommended: true, elevationGainM: 8, elevationLossM: 4, elevationChangePerKm: 14.2 },
      },
    },
    {
      method: "GET",
      path: "/trails?lat=-6.9036&lng=107.6265&radiusM=1000&minKcal=100&maxKcal=150",
      auth: "X-API-Key",
      description: "Lokasi wisata jalan kaki di sekitar + rute wisata terukur, dari API kelompok Salma. lat dan lng wajib; radiusM (bawaan 1000), minKcal, maxKcal opsional",
      input: null,
      output: {
        places: [
          { id: "wp-cilaki-03", name: "Taman Cibeunying", category: "taman", description: "Taman kota teduh dengan pohon-pohon besar dan jalur jalan kaki.", lat: -6.90522, lng: 107.62445, distanceM: 289, trailId: "trail-taman-cilaki", trailTitle: "Museum Geologi & Taman Tematik Cilaki", umkmName: "Gerobak Es Kelapa Cibeunying", promo: "Potongan Rp 2.000 es kelapa muda" },
        ],
        trails: [
          { id: "trail-taman-cilaki", name: "Museum Geologi & Taman Tematik Cilaki", theme: "alam", description: "Dari fosil dan batuan di Museum Geologi, menyusuri taman-taman rindang sepanjang Jalan Cilaki.", city: "Bandung", distanceM: 1500, durationMin: 40, steps: 2000, caloriesKcal: 100, difficulty: "Mudah" },
        ],
      },
    },
    {
      method: "GET",
      path: "/nutrition?q=tempeh",
      auth: "X-API-Key",
      description: "Gizi makanan per 100 g dari API kelompok Dani. q = nama makanan dalam bahasa Inggris",
      input: null,
      output: { source: "usda", items: [{ name: "Tempeh", per100g: { caloriesKcal: 192, proteinG: 20.3, fatG: 10.8, carbsG: 7.6 } }] },
    },
    {
      method: "POST",
      path: "/auth/register",
      auth: "X-API-Key",
      description: "Daftar akun baru. weightKg opsional",
      input: { name: "Nyam Tester", email: "tester@contoh.test", password: "Rahasia123", weightKg: 68 },
      output: { token: "eyJhbGciOi...", expiresIn: 604800, user: { id: "u3n8d2k5p0abcde", name: "Nyam Tester", email: "tester@contoh.test" } },
    },
    {
      method: "POST",
      path: "/auth/login",
      auth: "X-API-Key",
      description: "Masuk, dapat token (berlaku 7 hari)",
      input: { email: "demo@fullyfilled.app", password: "Demo1234" },
      output: "sama dengan /auth/register",
    },
    {
      method: "GET",
      path: "/me",
      auth: "X-API-Key + Bearer",
      description: "Akun dan profil sendiri",
      input: null,
      output: {
        user: { id: "u3n8d2k5p0abcde", name: "Nyam Tester", email: "tester@contoh.test" },
        profile: { currentKg: 68, goalKg: 62, heightCm: 160, ageYears: 21, sex: "female", dailyWalkTargetM: 3000 },
      },
    },
    {
      method: "PUT",
      path: "/me/profile",
      auth: "X-API-Key + Bearer",
      description: "Ganti seluruh profil. Field yang tidak dikirim atau null akan dikosongkan",
      input: { currentKg: 67.5, goalKg: 62, heightCm: 160, ageYears: 21, sex: "female", dailyWalkTargetM: 3000 },
      output: "profil setelah disimpan (bentuk sama dengan input)",
    },
    {
      method: "POST",
      path: "/walk-plans",
      auth: "X-API-Key + Bearer",
      description: "Simpan rencana jalan. activity: walk, jog, atau run (bawaan walk)",
      input: { origin: { lat: -6.8915, lng: 107.6098 }, destination: { lat: -6.9025, lng: 107.6186 }, destinationName: "Taman Lansia", activity: "walk" },
      output: { id: "wp7k2m9x4q1abcd", destinationName: "Taman Lansia", distanceM: 2258, activity: "walk", durationMin: 28, caloriesKcal: 111, status: "planned", createdAt: "2026-12-07T08:00:00.000Z", completedAt: null },
    },
    {
      method: "GET",
      path: "/walk-plans?status=completed&limit=20",
      auth: "X-API-Key + Bearer",
      description: "Riwayat rencana jalan, terbaru lebih dulu. Query opsional",
      input: null,
      output: { items: ["rencana jalan (bentuk sama dengan output POST /walk-plans)"] },
    },
    {
      method: "PATCH",
      path: "/walk-plans/{id}/complete",
      auth: "X-API-Key + Bearer",
      description: "Tandai rencana jalan selesai dan perbarui progres hari ini",
      input: null,
      output: { walkPlan: "rencana jalan dengan status completed", progress: "sama dengan output GET /progress/today" },
    },
    {
      method: "GET",
      path: "/progress/today",
      auth: "X-API-Key + Bearer",
      description: "Progres jalan hari ini (WIB)",
      input: null,
      output: { date: "2026-12-07", walkedM: 2258, burnedKcal: 111, completedWalks: 1, dailyTargetM: 3000, remainingM: 742 },
    },
  ],
};

// GET /api → info singkat dan daftar endpoint
systemRouter.get("/", (_req, res) => {
  res.json({
    service: "fullyfilled-core",
    name: "FullyFilled Core Service (inggrisbng2)",
    version: "0.1.0",
    description: "Rute jalan kaki sehat, estimasi kalori, dan progres target harian.",
    docs: "https://inggrisbng2.stei.site/api/docs/",
    endpoints: [
      { method: "GET", path: "/api/health", auth: "none", description: "Cek service dan database" },
      {
        method: "POST",
        path: "/api/walk-plans/estimate",
        auth: "X-API-Key",
        description: "Rute jalan kaki, jarak, durasi, dan estimasi kalori",
      },
      {
        method: "POST",
        path: "/api/walk-plans/terrain",
        auth: "X-API-Key",
        description: "Rekomendasi trek: landai atau berbukit, dari data elevasi",
      },
      {
        method: "GET",
        path: "/api/nutrition?q=tempeh",
        auth: "X-API-Key",
        description: "Gizi makanan per 100 g (USDA, lewat API Intakely kelompok Dani)",
      },
      {
        method: "GET",
        path: "/api/trails?lat=-6.90&lng=107.62",
        auth: "X-API-Key",
        description: "Lokasi wisata jalan kaki di sekitar + rute wisata terukur (lewat API kelompok Salma)",
      },
      { method: "POST", path: "/api/auth/register", auth: "X-API-Key", description: "Daftar akun, dapat token JWT" },
      { method: "POST", path: "/api/auth/login", auth: "X-API-Key", description: "Masuk, dapat token JWT" },
      { method: "GET", path: "/api/me", auth: "X-API-Key + Bearer JWT", description: "Akun dan profil sendiri" },
      { method: "PUT", path: "/api/me/profile", auth: "X-API-Key + Bearer JWT", description: "Ubah profil" },
      {
        method: "POST",
        path: "/api/walk-plans",
        auth: "X-API-Key + Bearer JWT",
        description: "Simpan rencana jalan (dihitung ulang di server)",
      },
      { method: "GET", path: "/api/walk-plans", auth: "X-API-Key + Bearer JWT", description: "Riwayat rencana jalan" },
      {
        method: "PATCH",
        path: "/api/walk-plans/{id}/complete",
        auth: "X-API-Key + Bearer JWT",
        description: "Tandai selesai, perbarui progres",
      },
      { method: "GET", path: "/api/progress/today", auth: "X-API-Key + Bearer JWT", description: "Progres hari ini" },
    ],
  });
});
// GET /api/health → cek service dan database (PocketBase)
systemRouter.get("/health", async (_req, res) => {
  let database: "ok" | "down" = "down";
  try {
    const r = await fetch(`${config.pbUrl}/api/health`, {
      signal: AbortSignal.timeout(3000),
    });
    if (r.ok) database = "ok";
  } catch {
    // PocketBase tidak terjangkau: biarkan status "down"
  }

  const healthy = database === "ok";
  res.status(healthy ? 200 : 503).json({
    status: healthy ? "ok" : "degraded",
    service: "fullyfilled-core",
    database,
    time: new Date().toISOString(),
  });
});
// GET /api/docs → dokumentasi API (JSON dengan indentasi supaya mudah dibaca)
systemRouter.get("/docs", (_req, res) => {
  res.type("json").send(JSON.stringify(DOCS, null, 2));
});
