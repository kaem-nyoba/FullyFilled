import express from "express";
import { config } from "./config";
import { errorHandler, notFound } from "./interfaces/http/errors";
import { accountRouter } from "./interfaces/http/routes/account";
import { nutritionRouter } from "./interfaces/http/routes/nutrition";
import { systemRouter } from "./interfaces/http/routes/system";
import { trailsRouter } from "./interfaces/http/routes/trails";
import { walkPlansRouter } from "./interfaces/http/routes/walkPlans";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1); // di belakang Nginx: pakai IP asli pengguna
app.use(express.json({ limit: "100kb" }));

app.use("/api", systemRouter); // /, /health, /docs
app.use("/api", walkPlansRouter); // estimasi, terrain, rencana jalan, progres
app.use("/api", accountRouter); // daftar, masuk, profil
app.use("/api", nutritionRouter); // gizi (API kelompok Dani)
app.use("/api", trailsRouter); // trek wisata (API kelompok Salma)
app.use(notFound);
app.use(errorHandler);

const server = app.listen(config.port, () => {
  console.log(`core-service berjalan di port ${config.port}`);
});

// Matikan dengan rapi saat Docker menghentikan container.
function stop() {
  server.close(() => process.exit(0));
}
process.on("SIGTERM", stop);
process.on("SIGINT", stop);