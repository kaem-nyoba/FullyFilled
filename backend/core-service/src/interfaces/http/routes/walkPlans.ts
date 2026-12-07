import { Router } from "express";
import { assessRouteTerrain, estimateWalk } from "../../../application/walk";
import { completeWalkPlan, createWalkPlan, progressToday } from "../../../application/walkPlans";
import type { ActivityType } from "../../../domain/walk";
import type { WalkPlanStatus } from "../../../domain/walkPlan";
import { listWalkPlans } from "../../../infrastructure/pocketbase/repositories";
import { requireApiKey, requireUser } from "../middleware";
import { assertValid, readBody, readLatLng, readNumber, type Detail } from "../validation";

const ACTIVITIES: readonly ActivityType[] = ["walk", "jog", "run"];
const STATUSES: readonly WalkPlanStatus[] = ["planned", "completed"];

export const walkPlansRouter = Router();

// ===== Tanpa login (cukup API key) =====

// POST /api/walk-plans/estimate → rute, jarak, durasi, kalori
walkPlansRouter.post("/walk-plans/estimate", requireApiKey, async (req, res) => {
  const details: Detail[] = [];
  const body = req.body ?? {};
  const origin = readLatLng(body.origin, "origin", details);
  const destination = readLatLng(body.destination, "destination", details);
  const weightKg = readNumber(body.weightKg, "weightKg", 20, 300, details);
  const bodyProfile = readBody(body, details);
  assertValid(details);

  res.json(await estimateWalk({ origin, destination, weightKg, body: bodyProfile }));
});

// POST /api/walk-plans/terrain → landai atau berbukit
walkPlansRouter.post("/walk-plans/terrain", requireApiKey, async (req, res) => {
  const details: Detail[] = [];
  const body = req.body ?? {};
  const origin = readLatLng(body.origin, "origin", details);
  const destination = readLatLng(body.destination, "destination", details);
  assertValid(details);

  res.json(await assessRouteTerrain({ origin, destination }));
});

// ===== Wajib login (API key + Bearer token) =====

// POST /api/walk-plans { origin, destination, destinationName?, activity } → 201 rencana jalan
walkPlansRouter.post("/walk-plans", requireApiKey, requireUser, async (req, res) => {
  const details: Detail[] = [];
  const body = req.body ?? {};
  const origin = readLatLng(body.origin, "origin", details);
  const destination = readLatLng(body.destination, "destination", details);
  const activity = body.activity ?? "walk";
  if (!ACTIVITIES.includes(activity)) details.push({ field: "activity", message: 'Harus "walk", "jog", atau "run".' });
  const destinationName =
    typeof body.destinationName === "string" ? body.destinationName.trim().slice(0, 100) : undefined;
  assertValid(details);

  const plan = await createWalkPlan(res.locals.userId as string, {
    origin,
    destination,
    destinationName,
    activity,
  });
  res.status(201).json(plan);
});

// GET /api/walk-plans?status=completed&limit=20 → { items }
walkPlansRouter.get("/walk-plans", requireApiKey, requireUser, async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  if (status !== undefined && !STATUSES.includes(status as WalkPlanStatus)) {
    assertValid([{ field: "status", message: 'Harus "planned" atau "completed".' }]);
  }
  const items = await listWalkPlans(res.locals.userId as string, {
    status: status as WalkPlanStatus | undefined,
    limit,
  });
  res.json({ items });
});

// PATCH /api/walk-plans/:id/complete → { walkPlan, progress }
walkPlansRouter.patch("/walk-plans/:id/complete", requireApiKey, requireUser, async (req, res) => {
  res.json(await completeWalkPlan(res.locals.userId as string, String(req.params.id)));
});

// GET /api/progress/today → progres jalan hari ini
walkPlansRouter.get("/progress/today", requireApiKey, requireUser, async (_req, res) => {
  res.json(await progressToday(res.locals.userId as string));
});