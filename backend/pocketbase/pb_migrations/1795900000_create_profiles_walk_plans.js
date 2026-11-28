// Migration PocketBase (dijalankan oleh PocketBase saat start, bukan oleh Node/TypeScript).
// Membuat koleksi data pengguna FullyFilled. Hanya core-service (akun superuser) yang mengakses,
// jadi semua aturan API dikosongkan (null = tertutup untuk publik).
migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");

    const profiles = new Collection({
      type: "base",
      name: "profiles",
      listRule: null,
      viewRule: null,
      createRule: null,
      updateRule: null,
      deleteRule: null,
      fields: [
        { type: "relation", name: "user", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
        { type: "number", name: "currentKg", min: 20, max: 300 },
        { type: "number", name: "goalKg", min: 20, max: 300 },
        { type: "number", name: "heightCm", min: 100, max: 250 },
        { type: "number", name: "ageYears", min: 13, max: 100, onlyInt: true },
        { type: "select", name: "sex", values: ["male", "female"], maxSelect: 1 },
        { type: "number", name: "dailyWalkTargetM", min: 500, max: 20000, onlyInt: true },
        { type: "autodate", name: "created", onCreate: true, onUpdate: false },
        { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
      ],
      indexes: ["CREATE UNIQUE INDEX idx_profiles_user ON profiles (user)"],
    });
    app.save(profiles);

    const walkPlans = new Collection({
      type: "base",
      name: "walk_plans",
      listRule: null,
      viewRule: null,
      createRule: null,
      updateRule: null,
      deleteRule: null,
      fields: [
        { type: "relation", name: "user", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
        { type: "text", name: "destinationName", max: 100 },
        { type: "json", name: "origin", required: true },
        { type: "json", name: "destination", required: true },
        { type: "number", name: "distanceM", required: true, min: 0, onlyInt: true },
        { type: "select", name: "activity", required: true, values: ["walk", "jog", "run"], maxSelect: 1 },
        { type: "number", name: "durationMin", required: true, min: 0, onlyInt: true },
        { type: "number", name: "caloriesKcal", required: true, min: 0, onlyInt: true },
        { type: "select", name: "status", required: true, values: ["planned", "completed"], maxSelect: 1 },
        { type: "date", name: "completedAt" },
        { type: "autodate", name: "created", onCreate: true, onUpdate: false },
        { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
      ],
      indexes: ["CREATE INDEX idx_walk_plans_user ON walk_plans (user, created)"],
    });
    app.save(walkPlans);
  },
  (app) => {
    // Kebalikan migration: hapus kedua koleksi.
    app.delete(app.findCollectionByNameOrId("walk_plans"));
    app.delete(app.findCollectionByNameOrId("profiles"));
  },
);