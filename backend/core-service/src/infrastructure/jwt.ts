import jwt from "jsonwebtoken";
import { config } from "../config";
import { DomainError } from "../domain/errors";
import type { User } from "../domain/account";

const ISSUER = "fullyfilled-core";

function secret(): string {
  if (!config.jwtSecret) {
    throw new DomainError("AUTH_UNAVAILABLE", "Fitur akun belum dikonfigurasi di server.");
  }
  return config.jwtSecret;
}

/** Membuat token JWT untuk pengguna. `sub` (subject) berisi ID pengguna. */
export function signToken(user: User): { token: string; expiresIn: number } {
  const token = jwt.sign({ name: user.name, email: user.email }, secret(), {
    subject: user.id,
    issuer: ISSUER,
    algorithm: "HS256",
    expiresIn: config.jwtExpiresInSec,
  });
  return { token, expiresIn: config.jwtExpiresInSec };
}

/** ID pengguna dari token, atau null bila token palsu, rusak, atau kedaluwarsa. */
export function verifyToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, secret(), { issuer: ISSUER, algorithms: ["HS256"] });
    return typeof payload === "object" && typeof payload.sub === "string" ? payload.sub : null;
  } catch (error) {
    if (error instanceof DomainError) throw error;
    return null;
  }
}
