import { Router } from "express";
import { getMe, login, register, updateProfile, type AccountDeps } from "../../../application/account";
import type { Profile } from "../../../domain/user";
import { signToken } from "../../../infrastructure/jwt";
import { PbProfileRepository, PbUserRepository } from "../../../infrastructure/pocketbase/repositories";
import { requireApiKey } from "../apiKey";
import { requireUser } from "../requireUser";
import {
  assertValid,
  readBody,
  readEmail,
  readNumber,
  readOptionalNumber,
  readString,
  type Detail,
} from "../validation";

const deps: AccountDeps = { users: new PbUserRepository(), profiles: new PbProfileRepository() };
export const accountRouter = Router();

// POST /api/auth/register { name, email, password, weightKg? } → 201 { token, expiresIn, user }
accountRouter.post("/auth/register", requireApiKey, async (req, res) => {
  const details: Detail[] = [];
  const body = req.body ?? {};
  const name = readString(body.name, "name", 2, 50, details);
  const email = readEmail(body.email, details);
  const password = typeof body.password === "string" ? body.password : "";
  if (password.length < 8 || password.length > 72) {
    details.push({ field: "password", message: "Kata sandi 8–72 karakter." });
  }
  const weightKg = body.weightKg === undefined ? undefined : readNumber(body.weightKg, "weightKg", 20, 300, details);
  assertValid(details);

  const user = await register(deps, { name, email, password, weightKg });
  res.status(201).json({ ...signToken(user), user });
});

// POST /api/auth/login { email, password } → { token, expiresIn, user }
accountRouter.post("/auth/login", requireApiKey, async (req, res) => {
  const details: Detail[] = [];
  const body = req.body ?? {};
  const email = readEmail(body.email, details);
  const password = typeof body.password === "string" ? body.password : "";
  if (password === "") details.push({ field: "password", message: "Kata sandi wajib diisi." });
  assertValid(details);

  const user = await login(deps, { email, password });
  res.json({ ...signToken(user), user });
});

// GET /api/me → { user, profile }
accountRouter.get("/me", requireApiKey, requireUser, async (_req, res) => {
  res.json(await getMe(deps, res.locals.userId as string));
});

// PUT /api/me/profile → profil lengkap (null = dikosongkan)
accountRouter.put("/me/profile", requireApiKey, requireUser, async (req, res) => {
  const details: Detail[] = [];
  const body = req.body ?? {};
  const bodyProfile = readBody(body, details);
  const profile: Profile = {
    currentKg: readOptionalNumber(body.currentKg, "currentKg", 20, 300, details),
    goalKg: readOptionalNumber(body.goalKg, "goalKg", 20, 300, details),
    heightCm: bodyProfile?.heightCm ?? null,
    ageYears: bodyProfile ? Math.round(bodyProfile.ageYears) : null,
    sex: bodyProfile?.sex ?? null,
    dailyWalkTargetM: readOptionalNumber(body.dailyWalkTargetM, "dailyWalkTargetM", 500, 20000, details),
  };
  assertValid(details);

  res.json(await updateProfile(deps, res.locals.userId as string, profile));
});
