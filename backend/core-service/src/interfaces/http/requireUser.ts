import type { RequestHandler } from "express";
import { verifyToken } from "../../infrastructure/jwt";
import { AppError } from "./errors";

/**
 * Wajib masuk: header `Authorization: Bearer <JWT>`. ID pengguna dari token disimpan di
 * `res.locals.userId`, dan hanya ID ini yang dipakai untuk membaca/menulis data pengguna.
 */
export const requireUser: RequestHandler = (req, res, next) => {
  const header = req.header("Authorization") ?? "";
  const [scheme, token] = header.split(" ");
  const userId = scheme === "Bearer" && token ? verifyToken(token) : null;
  if (!userId) {
    next(new AppError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu."));
    return;
  }
  res.locals.userId = userId;
  next();
};
