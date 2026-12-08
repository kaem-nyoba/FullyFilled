import { Router } from "express";
import { searchTrails } from "../../../infrastructure/trailProvider";
import { requireApiKey } from "../middleware";
import { assertValid, readQueryNumber, type Detail } from "../validation";

export const trailsRouter = Router();

// GET /api/trails?lat=&lng=&radiusM=&minKcal=&maxKcal=
// Lokasi wisata jalan kaki di sekitar + rute wisata terukur, dari NusaJalur (API kelompok Salma).
trailsRouter.get("/trails", requireApiKey, async (req, res) => {
  const details: Detail[] = [];
  const q = req.query;
  const lat = readQueryNumber(q.lat, "lat", -90, 90, details);
  const lng = readQueryNumber(q.lng, "lng", -180, 180, details);
  if (lat === undefined) details.push({ field: "lat", message: "Wajib diisi." });
  if (lng === undefined) details.push({ field: "lng", message: "Wajib diisi." });
  const radiusM = readQueryNumber(q.radiusM, "radiusM", 100, 10000, details);
  const minKcal = readQueryNumber(q.minKcal, "minKcal", 0, 5000, details);
  const maxKcal = readQueryNumber(q.maxKcal, "maxKcal", 0, 5000, details);
  assertValid(details);

  const result = await searchTrails({
    near: { lat: Number(lat), lng: Number(lng) }, // sudah pasti angka: dicek di atas
    radiusM: radiusM ?? 1000,
    minKcal,
    maxKcal,
  });
  res.json(result);
});
