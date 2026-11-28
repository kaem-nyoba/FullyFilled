import { Router } from "express";
import { estimateWalk } from "../../../application/estimateWalk";
import { DomainError } from "../../../domain/errors";
import type { LatLng } from "../../../domain/walk";
import { OsrmRouteProvider } from "../../../infrastructure/osrmRouteProvider";
import { requireApiKey } from "../apiKey";
import type { BodyProfile } from "../../../domain/activity";
import { assessRouteTerrain } from "../../../application/assessRouteTerrain";
import { OpenMeteoElevationProvider } from "../../../infrastructure/openMeteoElevationProvider";


const routeProvider = new OsrmRouteProvider();
const elevationProvider = new OpenMeteoElevationProvider();
export const walkPlansRouter = Router();

type Detail = { field: string; message: string };

function readNumber(value: unknown, field: string, min: number, max: number, details: Detail[]): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
    details.push({ field, message: `Harus angka antara ${min} dan ${max}.` });
    return NaN;
  }
  return value;
}

function readLatLng(value: unknown, field: string, details: Detail[]): LatLng {
  const v = (value ?? {}) as { lat?: unknown; lng?: unknown };
  return {
    lat: readNumber(v.lat, `${field}.lat`, -90, 90, details),
    lng: readNumber(v.lng, `${field}.lng`, -180, 180, details),
  };
}
const BODY_FIELDS = ["heightCm", "ageYears", "sex"] as const;

// Data tubuh opsional: dikirim ketiganya atau tidak sama sekali.
function readBody(b: Record<string, unknown>, details: Detail[]): BodyProfile | undefined {
  const sent = BODY_FIELDS.filter((f) => b[f] !== undefined && b[f] !== null);
  if (sent.length === 0) return undefined; // tidak dikirim → nanti pakai template

  if (sent.length < BODY_FIELDS.length) {
    for (const f of BODY_FIELDS) {
      if (!sent.includes(f)) {
        details.push({ field: f, message: "Wajib diisi bila heightCm, ageYears, atau sex dikirim." });
      }
    }
    return undefined;
  }

  const heightCm = readNumber(b.heightCm, "heightCm", 100, 250, details);
  const ageYears = readNumber(b.ageYears, "ageYears", 13, 100, details);
  if (b.sex !== "male" && b.sex !== "female") {
    details.push({ field: "sex", message: 'Harus "male" atau "female".' });
  }
  return { heightCm, ageYears, sex: b.sex as BodyProfile["sex"] };
}

walkPlansRouter.post("/walk-plans/estimate", requireApiKey, async (req, res) => {
  const details: Detail[] = [];
  const body = req.body ?? {};
  const origin = readLatLng(body.origin, "origin", details);
  const destination = readLatLng(body.destination, "destination", details);
  const weightKg = readNumber(body.weightKg, "weightKg", 20, 300, details);
  const body_ = readBody(body, details);

  if (details.length > 0) {
    throw new DomainError("VALIDATION_ERROR", "Data yang dikirim tidak valid.", details);
  }

  const result = await estimateWalk(routeProvider, { origin, destination, weightKg, body: body_ });
  res.json(result);
});
walkPlansRouter.post("/walk-plans/terrain", requireApiKey, async (req, res) => {
  const details: Detail[] = [];
  const body = req.body ?? {};
  const origin = readLatLng(body.origin, "origin", details);
  const destination = readLatLng(body.destination, "destination", details);

  if (details.length > 0) {
    throw new DomainError("VALIDATION_ERROR", "Data yang dikirim tidak valid.", details);
  }

  const result = await assessRouteTerrain(routeProvider, elevationProvider, { origin, destination });
  res.json(result);
});