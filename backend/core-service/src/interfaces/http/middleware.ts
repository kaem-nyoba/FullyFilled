import type { RequestHandler } from "express";
import { config } from "../../config";
import { verifyToken } from "../../infrastructure/jwt";
import { AppError } from "./errors";

// Wajib API key: header `X-API-Key` harus terdaftar di API_KEYS.
export const requireApiKey: RequestHandler = (req, res, next) => {
  const key = req.header("X-API-Key");
  const client = key ? config.apiKeys.get(key) : undefined;
  if (!client) {
    next(new AppError(401, "UNAUTHORIZED", "API key tidak valid."));
    return;
  }
  res.locals.apiClient = client; // nama kelompok pemilik kunci, berguna untuk log
  next();
};

// Wajib login: header `Authorization: Bearer <JWT>`. ID pengguna disimpan di res.locals.userId.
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