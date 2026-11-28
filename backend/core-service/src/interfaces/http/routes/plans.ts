import { Router } from "express";
import {
  completeWalkPlan,
  createWalkPlan,
  listWalkPlans,
  progressToday,
  type WalkPlanDeps,
} from "../../../application/walkPlans";
import type { ActivityType } from "../../../domain/activity";
import type { WalkPlanStatus } from "../../../domain/user";
import { OsrmRouteProvider } from "../../../infrastructure/osrmRouteProvider";
import { PbProfileRepository, PbWalkPlanRepository } from "../../../infrastructure/pocketbase/repositories";
import { requireApiKey } from "../apiKey";
import { requireUser } from "../requireUser";
import { assertValid, readLatLng, type Detail } from "../validation";

const deps: WalkPlanDeps = {
  routes: new OsrmRouteProvider(),
  profiles: new PbProfileRepository(),
  walkPlans: new PbWalkPlanRepository(),
};
const ACTIVITIES: readonly ActivityType[] = ["walk", "jog", "run"];
const STATUSES: readonly WalkPlanStatus[] = ["planned", "completed"];

// Semua endpoint di sini butuh API key aplikasi DAN token login pengguna.
export const plansRouter = Router();

// POST /api/walk-plans { origin, destination, destinationName?, activity } → 201 rencana jalan
plansRouter.post("/walk-plans", requireApiKey, requireUser, async (req, res) => {
  const details: Detail[] = [];
  const body = req.body ?? {};
  const origin = readLatLng(body.origin, "origin", details);
  const destination = readLatLng(body.destination, "destination", details);
  const activity = body.activity ?? "walk";
  if (!ACTIVITIES.includes(activity)) details.push({ field: "activity", message: 'Harus "walk", "jog", atau "run".' });
  const destinationName =
    typeof body.destinationName === "string" ? body.destinationName.trim().slice(0, 100) : undefined;
  assertValid(details);

  const plan = await createWalkPlan(deps, res.locals.userId as string, {
    origin,
    destination,
    destinationName,
    activity,
  });
  res.status(201).json(plan);
});

// GET /api/walk-plans?status=completed&limit=20 → { items }
plansRouter.get("/walk-plans", requireApiKey, requireUser, async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  if (status !== undefined && !STATUSES.includes(status as WalkPlanStatus)) {
    assertValid([{ field: "status", message: 'Harus "planned" atau "completed".' }]);
  }
  const items = await listWalkPlans(deps, res.locals.userId as string, {
    status: status as WalkPlanStatus | undefined,
    limit,
  });
  res.json({ items });
});

// PATCH /api/walk-plans/:id/complete → { walkPlan, progress }
plansRouter.patch("/walk-plans/:id/complete", requireApiKey, requireUser, async (req, res) => {
  res.json(await completeWalkPlan(deps, res.locals.userId as string, String(req.params.id)));
});

// GET /api/progress/today → progres jalan hari ini
plansRouter.get("/progress/today", requireApiKey, requireUser, async (_req, res) => {
  res.json(await progressToday(deps, res.locals.userId as string));
});
