import { Router } from "express";
import type { TrailQuery } from "../../../domain/trail";
import { SalmaTrailProvider } from "../../../infrastructure/salmaTrailProvider";
import { requireApiKey } from "../apiKey";
import { assertValid, type Detail } from "../validation";

const trails = new SalmaTrailProvider();
export const trailsRouter = Router();

function queryText(value: unknown, field: string, details: Detail[]): string | undefined {
  if (value === undefined) return undefined;
  const text = typeof value === "string" ? value.trim() : "";
  if (text.length < 1 || text.length > 50) details.push({ field, message: "Harus teks 1–50 karakter." });
  return text;
}

function queryNumber(value: unknown, field: string, min: number, max: number, details: Detail[]) {
  if (value === undefined) return undefined;
  const n = typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  if (!Number.isFinite(n) || n < min || n > max) details.push({ field, message: `Harus angka antara ${min} dan ${max}.` });
  return n;
}

// GET /api/trails?theme=&city=&maxDurationMin=&lat=&lng=
// Trek wisata jalan kaki dari API kelompok Salma (dipanggil lewat server ini).
trailsRouter.get("/trails", requireApiKey, async (req, res) => {
  const details: Detail[] = [];
  const q = req.query;
  const query: TrailQuery = {
    theme: queryText(q.theme, "theme", details),
    city: queryText(q.city, "city", details),
    maxDurationMin: queryNumber(q.maxDurationMin, "maxDurationMin", 1, 600, details),
  };
  const lat = queryNumber(q.lat, "lat", -90, 90, details);
  const lng = queryNumber(q.lng, "lng", -180, 180, details);
  if ((lat === undefined) !== (lng === undefined)) {
    details.push({ field: lat === undefined ? "lat" : "lng", message: "lat dan lng dikirim berdua." });
  } else if (lat !== undefined && lng !== undefined) {
    query.near = { lat, lng };
  }
  assertValid(details);

  res.json(await trails.search(query));
});
