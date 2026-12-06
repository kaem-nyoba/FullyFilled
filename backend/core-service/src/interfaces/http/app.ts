import express from "express";
import { errorHandler, notFound } from "./errors";
import { accountRouter } from "./routes/account";
import { healthRouter } from "./routes/health";
import { nutritionRouter } from "./routes/nutrition";
import { plansRouter } from "./routes/plans";
import { rootRouter } from "./routes/root";
import { trailsRouter } from "./routes/trails";
import { docsRouter } from "./routes/docs";
import { walkPlansRouter } from "./routes/walkPlans";

export function App() {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "100kb" }));

  app.use("/api", rootRouter);
  app.use("/api", healthRouter);
  app.use("/api", walkPlansRouter); // /walk-plans/estimate dan /walk-plans/terrain (tanpa login)
  app.use("/api", plansRouter); // rencana jalan tersimpan + progres (wajib login)
  app.use("/api", accountRouter); // daftar, masuk, profil
  app.use("/api", nutritionRouter);
  app.use("/api", trailsRouter);
  app.use("/api", docsRouter); // dokumentasi: /api/docs/
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
