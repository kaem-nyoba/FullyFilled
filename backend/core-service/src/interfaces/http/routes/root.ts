import { Router } from "express";

export const rootRouter = Router();

rootRouter.get("/", (_req, res) => {
  res.json({
    service: "fullyfilled-core",
    name: "FullyFilled Core Service (inggrisbng2)",
    version: "0.1.0",
    description: "Rute jalan kaki sehat, estimasi kalori, dan progres target harian.",
    docs: {
      readme: "https://github.com/kaem-nyoba/FullyFilled/blob/main/backend/README.md",
      openapi: "https://github.com/kaem-nyoba/FullyFilled/blob/main/backend/openapi.yaml",
    },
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
        path: "/api/trails?city=Bandung&lat=-6.90&lng=107.62",
        auth: "X-API-Key",
        description: "Trek wisata jalan kaki terkurasi (lewat API kelompok Salma)",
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