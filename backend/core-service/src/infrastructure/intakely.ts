import { config } from "../config";
import { DomainError } from "../domain/errors";

/** Gizi per 100 g. null = data tidak tersedia (berbeda dengan 0). */
export type Per100g = { caloriesKcal: number | null; proteinG: number | null; fatG: number | null; carbsG: number | null };
export type Food = { id: string; fdcId?: number; name: string; per100g: Per100g };
export type FoodSearchResult = { source: "usda" | "sample"; items: Food[] };

// Bentuk response API Intakely (kelompok Dani). Hanya dipakai di file ini.
type IntakelyFood = { id?: unknown; fdcId?: unknown; name?: unknown; per100g?: Record<string, unknown> };
type IntakelyResponse = { source?: unknown; items?: IntakelyFood[] };

const numberOrNull = (value: unknown) => (typeof value === "number" ? value : null);

/** Terjemahkan satu makanan dari format Dani ke format kita. */
function toFood(raw: IntakelyFood): Food {
  const n = raw.per100g ?? {};
  return {
    id: String(raw.id),
    ...(typeof raw.fdcId === "number" ? { fdcId: raw.fdcId } : {}),
    name: String(raw.name),
    per100g: {
      caloriesKcal: numberOrNull(n.caloriesKcal),
      proteinG: numberOrNull(n.proteinG),
      fatG: numberOrNull(n.fatG),
      carbsG: numberOrNull(n.carbsG),
    },
  };
}

/** Cari gizi makanan (nama dalam bahasa Inggris) di API Intakely. Partner key hanya ada di server ini. */
export async function searchFoods(q: string): Promise<FoodSearchResult> {
  const unavailable = new DomainError("NUTRITION_UNAVAILABLE", "Layanan gizi sedang tidak tersedia, coba lagi nanti.");
  if (!config.intakelyKey) throw unavailable;

  const startedAt = Date.now();
  let status: number | string = "gagal";
  try {
    const response = await fetch(`${config.intakelyBaseUrl}/api/v1/ingredients?q=${encodeURIComponent(q)}`, {
      headers: { "X-API-Key": config.intakelyKey },
      signal: AbortSignal.timeout(8000),
    });
    status = response.status;
    if (!response.ok) throw unavailable;

    const body = (await response.json()) as IntakelyResponse;
    if (!Array.isArray(body.items)) throw unavailable;
    return {
      source: body.source === "sample" ? "sample" : "usda",
      items: body.items.filter((item) => item && typeof item.name === "string").map(toFood),
    };
  } catch {
    // Server Dani mati, timeout, 401/429/5xx, atau JSON rusak: app cukup mengenal satu error ini.
    throw unavailable;
  } finally {
    // Bukti integrasi untuk laporan: setiap pemanggilan dicatat. Partner key tidak ikut dicatat.
    console.log(`[intakely] GET /api/v1/ingredients q="${q}" → ${status} (${Date.now() - startedAt} ms)`);
  }
}