import { Router } from "express";
import { assessRouteTerrain } from "../../../application/assessRouteTerrain";
import { estimateWalk } from "../../../application/estimateWalk";
import { OpenMeteoElevationProvider } from "../../../infrastructure/openMeteoElevationProvider";
import { OsrmRouteProvider } from "../../../infrastructure/osrmRouteProvider";
import { requireApiKey } from "../apiKey";
import { assertValid, readBody, readLatLng, readNumber, type Detail } from "../validation";

const routeProvider = new OsrmRouteProvider();
const elevationProvider = new OpenMeteoElevationProvider();
export const walkPlansRouter = Router();

walkPlansRouter.post("/walk-plans/estimate", requireApiKey, async (req, res) => {
  const details: Detail[] = [];
  const body = req.body ?? {};
  const origin = readLatLng(body.origin, "origin", details);
  const destination = readLatLng(body.destination, "destination", details);
  const weightKg = readNumber(body.weightKg, "weightKg", 20, 300, details);
  const bodyProfile = readBody(body, details);
  assertValid(details);

  res.json(await estimateWalk(routeProvider, { origin, destination, weightKg, body: bodyProfile }));
});

walkPlansRouter.post("/walk-plans/terrain", requireApiKey, async (req, res) => {
  const details: Detail[] = [];
  const body = req.body ?? {};
  const origin = readLatLng(body.origin, "origin", details);
  const destination = readLatLng(body.destination, "destination", details);
  assertValid(details);

  res.json(await assessRouteTerrain(routeProvider, elevationProvider, { origin, destination }));
});
