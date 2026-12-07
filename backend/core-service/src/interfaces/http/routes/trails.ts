import { Router } from "express";
import type { TrailQuery } from "../../../domain/trail";
import { searchTrails } from "../../../infrastructure/trailProvider";
import { requireApiKey } from "../middleware";
import { assertValid, readQueryNumber, readQueryText, type Detail } from "../validation";

export const trailsRouter = Router();

// GET /api/trails?theme=&city=&maxDurationMin=&lat=&lng=
// Trek wisata jalan kaki dari API kelompok Salma (dipanggil lewat server ini).
trailsRouter.get("/trails", requireApiKey, async (req, res) => {
  const details: Detail[] = [];
  const q = req.query;
  const query: TrailQuery = {
    theme: readQueryText(q.theme, "theme", details),
    city: readQueryText(q.city, "city", details),
    maxDurationMin: readQueryNumber(q.maxDurationMin, "maxDurationMin", 1, 600, details),
  };
  const lat = readQueryNumber(q.lat, "lat", -90, 90, details);
  const lng = readQueryNumber(q.lng, "lng", -180, 180, details);
  if ((lat === undefined) !== (lng === undefined)) {
    details.push({ field: lat === undefined ? "lat" : "lng", message: "lat dan lng dikirim berdua." });
  } else if (lat !== undefined && lng !== undefined) {
    query.near = { lat, lng };
  }
  assertValid(details);

  res.json(await searchTrails(query));
});