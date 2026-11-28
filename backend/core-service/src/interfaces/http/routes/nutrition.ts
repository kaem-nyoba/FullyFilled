import { Router } from "express";
import { config } from "../../../config";
import { DomainError } from "../../../domain/errors";
import { requireApiKey } from "../apiKey";

export const nutritionRouter = Router();

// GET /api/nutrition?q=tempeh
// Meneruskan pencarian gizi ke API Intakely (kelompok Dani). Partner key hanya ada di server ini.
nutritionRouter.get("/nutrition", requireApiKey, async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  if (q.length === 0 || q.length > 100) {
    throw new DomainError("VALIDATION_ERROR", "Data yang dikirim tidak valid.", [
      { field: "q", message: "Isi nama makanan dalam bahasa Inggris, 1–100 karakter." },
    ]);
  }

  const unavailable = new DomainError(
    "NUTRITION_UNAVAILABLE",
    "Layanan gizi sedang tidak tersedia, coba lagi nanti.",
  );
  if (!config.intakelyKey) throw unavailable;

  const startedAt = Date.now();
  let status: number | string = "gagal";
  try {
    const response = await fetch(
      `${config.intakelyBaseUrl}/api/v1/ingredients?q=${encodeURIComponent(q)}`,
      {
        headers: { "X-API-Key": config.intakelyKey },
        signal: AbortSignal.timeout(8000),
      },
    );
    status = response.status;
    if (!response.ok) throw unavailable;
    res.json(await response.json());
  } catch {
    // Server Dani mati, timeout, 401/429/5xx, atau JSON rusak: app cukup mengenal satu error ini.
    throw unavailable;
  } finally {
    // Bukti integrasi untuk laporan: setiap pemanggilan dicatat. Partner key tidak ikut dicatat.
    console.log(`[intakely] GET /api/v1/ingredients q="${q}" → ${status} (${Date.now() - startedAt} ms)`);
  }
});
