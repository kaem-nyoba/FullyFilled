import { Router } from "express";
import { searchFoods } from "../../../infrastructure/intakely";
import { requireApiKey } from "../middleware";
import { assertValid } from "../validation";

export const nutritionRouter = Router();

// GET /api/nutrition?q=tempeh → gizi per 100 g dari API Intakely (kelompok Dani)
nutritionRouter.get("/nutrition", requireApiKey, async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  if (q.length === 0 || q.length > 100) {
    assertValid([{ field: "q", message: "Isi nama makanan dalam bahasa Inggris, 1–100 karakter." }]);
  }

  res.json(await searchFoods(q));
});