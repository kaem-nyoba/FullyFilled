import type { Profile, User } from "../../domain/account";
import { DomainError } from "../../domain/errors";
import type { ActivityType, LatLng, Sex } from "../../domain/walk";
import type { NewWalkPlan, WalkPlan, WalkPlanStatus } from "../../domain/walkPlan";
import { fromPbDate, isPbId, pbRequest, PocketBaseError, toPbDate } from "./pocketBaseClient";
// Bentuk record PocketBase (ACL: format ini tidak keluar dari folder infrastructure).
type PbUser = { id: string; name: string; email: string };
type PbProfile = {
  id: string;
  user: string;
  currentKg: number;
  goalKg: number;
  heightCm: number;
  ageYears: number;
  sex: Sex | "";
  dailyWalkTargetM: number;
};
type PbWalkPlan = {
  id: string;
  user: string;
  destinationName: string;
  origin: LatLng;
  destination: LatLng;
  distanceM: number;
  activity: ActivityType;
  durationMin: number;
  caloriesKcal: number;
  status: WalkPlanStatus;
  completedAt: string;
  created: string;
};
type PbList<T> = { items: T[] };

const toUser = (record: PbUser): User => ({ id: record.id, name: record.name, email: record.email });

// PocketBase menyimpan angka kosong sebagai 0 dan pilihan kosong sebagai "": diubah menjadi null.
const orNull = (value: number) => (value ? value : null);
const toProfile = (record: PbProfile): Profile => ({
  currentKg: orNull(record.currentKg),
  goalKg: orNull(record.goalKg),
  heightCm: orNull(record.heightCm),
  ageYears: orNull(record.ageYears),
  sex: record.sex || null,
  dailyWalkTargetM: orNull(record.dailyWalkTargetM),
});

const toWalkPlan = (record: PbWalkPlan): WalkPlan => ({
  id: record.id,
  userId: record.user,
  destinationName: record.destinationName || null,
  origin: record.origin,
  destination: record.destination,
  distanceM: record.distanceM,
  activity: record.activity,
  durationMin: record.durationMin,
  caloriesKcal: record.caloriesKcal,
  status: record.status,
  createdAt: fromPbDate(record.created) ?? "",
  completedAt: fromPbDate(record.completedAt),
});

/** Filter PocketBase yang aman: hanya menerima ID yang formatnya valid. */
function userFilter(userId: string): string {
  if (!isPbId(userId)) throw new DomainError("FORBIDDEN", "Akses ditolak.");
  return `user="${userId}"`;
}

// ===== User =====

export async function createUser(input: { name: string; email: string; password: string }): Promise<User> {
  try {
    const record = await pbRequest<PbUser>("/api/collections/users/records", {
      method: "POST",
      body: { ...input, passwordConfirm: input.password, emailVisibility: false },
    });
    return toUser(record);
  } catch (error) {
    if (error instanceof PocketBaseError && error.data.email?.code === "validation_not_unique") {
      throw new DomainError("EMAIL_TAKEN", "Email sudah terdaftar.");
    }
    if (error instanceof PocketBaseError && error.status === 400) {
      throw new DomainError("VALIDATION_ERROR", "Data akun tidak valid.");
    }
    throw error;
  }
}

/** User bila email + kata sandi cocok, null bila tidak. */
export async function verifyPassword(email: string, password: string): Promise<User | null> {
  try {
    // Endpoint login milik PocketBase: kata sandi dicocokkan dengan hash yang tersimpan.
    const auth = await pbRequest<{ record: PbUser }>("/api/collections/users/auth-with-password", {
      method: "POST",
      body: { identity: email, password },
      asSuperuser: false,
    });
    return toUser(auth.record);
  } catch (error) {
    if (error instanceof PocketBaseError && error.status === 400) return null;
    throw error;
  }
}

export async function findUser(id: string): Promise<User | null> {
  if (!isPbId(id)) return null;
  try {
    return toUser(await pbRequest<PbUser>(`/api/collections/users/records/${id}`));
  } catch (error) {
    if (error instanceof PocketBaseError && error.status === 404) return null;
    throw error;
  }
}

// ===== Profile =====

async function findProfileRecord(userId: string): Promise<PbProfile | null> {
  const filter = encodeURIComponent(userFilter(userId));
  const list = await pbRequest<PbList<PbProfile>>(
    `/api/collections/profiles/records?filter=${filter}&perPage=1&skipTotal=1`,
  );
  return list.items[0] ?? null;
}

export async function findProfile(userId: string): Promise<Profile | null> {
  const record = await findProfileRecord(userId);
  return record ? toProfile(record) : null;
}

/** Ganti seluruh profil (nilai null = dikosongkan). */
export async function saveProfile(userId: string, profile: Profile): Promise<Profile> {
  // null dikirim sebagai 0 / "" supaya field benar-benar dikosongkan di PocketBase.
  const body = {
    user: userId,
    currentKg: profile.currentKg ?? 0,
    goalKg: profile.goalKg ?? 0,
    heightCm: profile.heightCm ?? 0,
    ageYears: profile.ageYears ?? 0,
    sex: profile.sex ?? "",
    dailyWalkTargetM: profile.dailyWalkTargetM ?? 0,
  };
  const existing = await findProfileRecord(userId);
  const record = existing
    ? await pbRequest<PbProfile>(`/api/collections/profiles/records/${existing.id}`, { method: "PATCH", body })
    : await pbRequest<PbProfile>("/api/collections/profiles/records", { method: "POST", body });
  return toProfile(record);
}

// ===== Walk plan =====

export async function saveWalkPlan(plan: NewWalkPlan): Promise<WalkPlan> {
  const record = await pbRequest<PbWalkPlan>("/api/collections/walk_plans/records", {
    method: "POST",
    body: {
      user: plan.userId,
      destinationName: plan.destinationName ?? "",
      origin: plan.origin,
      destination: plan.destination,
      distanceM: plan.distanceM,
      activity: plan.activity,
      durationMin: plan.durationMin,
      caloriesKcal: plan.caloriesKcal,
      status: "planned",
    },
  });
  return toWalkPlan(record);
}

export async function findWalkPlan(id: string): Promise<WalkPlan | null> {
  if (!isPbId(id)) return null;
  try {
    return toWalkPlan(await pbRequest<PbWalkPlan>(`/api/collections/walk_plans/records/${id}`));
  } catch (error) {
    if (error instanceof PocketBaseError && error.status === 404) return null;
    throw error;
  }
}

export async function listWalkPlans(
  userId: string,
  options: { status?: WalkPlanStatus; limit: number },
): Promise<WalkPlan[]> {
  const status = options.status ? ` && status="${options.status}"` : "";
  const filter = encodeURIComponent(`${userFilter(userId)}${status}`);
  const list = await pbRequest<PbList<PbWalkPlan>>(
    `/api/collections/walk_plans/records?filter=${filter}&sort=-created&perPage=${options.limit}&skipTotal=1`,
  );
  return list.items.map(toWalkPlan);
}

export async function markWalkPlanCompleted(id: string, at: Date): Promise<WalkPlan> {
  const record = await pbRequest<PbWalkPlan>(`/api/collections/walk_plans/records/${id}`, {
    method: "PATCH",
    body: { status: "completed", completedAt: toPbDate(at) },
  });
  return toWalkPlan(record);
}

export async function listCompletedWalkPlansSince(userId: string, since: Date): Promise<WalkPlan[]> {
  const filter = encodeURIComponent(
    `${userFilter(userId)} && status="completed" && completedAt>="${toPbDate(since)}"`,
  );
  const list = await pbRequest<PbList<PbWalkPlan>>(
    `/api/collections/walk_plans/records?filter=${filter}&perPage=200&skipTotal=1`,
  );
  return list.items.map(toWalkPlan);
}