# Strategi Simplifikasi Kode Backend FullyFilled

Tujuan: kode backend (`backend/core-service`) **mudah dipahami junior developer**, dengan alur yang
**tidak banyak pindah file**, tetapi **tetap mengikuti kaidah Domain-Driven Design (DDD)**.

Dokumen ini adalah rencana. Belum ada kode yang diubah.

---

## 1. Kondisi sekarang

**Ukuran:** 31 file TypeScript, 1.785 baris.

```
src/
  server.ts, config.ts
  domain/          activity, errors, terrain, trail, user, walk          (6 file)
  application/     account, assessRouteTerrain, estimateWalk, walkPlans  (4 file)
  infrastructure/  jwt, osrmRouteProvider, openMeteoElevationProvider,
                   salmaTrailProvider, pocketbase/{pocketBaseClient, repositories}  (6 file)
  interfaces/http/ app, apiKey, errors, requireUser, validation          (5 file)
  interfaces/http/routes/ account, docs, health, nutrition, plans, root,
                   trails, walkPlans                                      (8 file)
```

**Seberapa jauh alurnya melompat.** Jumlah file yang dilewati satu endpoint. *File umum*
(app, middleware, validation, errors, config, jwt) dipakai semua endpoint, jad cukup dipahami sekaili.
*File fitur* adalah file yang harus dibuka untuk memahami logika endpoint itu sendiri.

| Endpoint | File fitur | File umum | Total |
|---|---|---|---|
| `POST /walk-plans/estimate` | routes/walkPlans → application/estimateWalk → domain/walk → domain/activity → infrastructure/osrmRouteProvider (**5**) | 6 | 11 |
| `POST /walk-plans` (simpan) | routes/plans → application/walkPlans → domain/user → application/estimateWalk → domain/walk → domain/activity → osrmRouteProvider → repositories → pocketBaseClient (**9**) | 8 | 17 |

Selain itu ada **lompatan tersembunyi**: application memanggil *interface* (`RouteProvider`,
`WalkPlanRepository`, dan sebagainya), jadi pembaca harus mencari sendiri class mana yang
benar-benar dipakai dan di mana class itu dibuat (`new ...` di file route).

**Yang sudah baik dan dipertahankan:**

- Domain murni: `domain/` tidak memanggil Express, PocketBase, atau API luar. Rumus kalori, BMR,
  dan penilaian trek mudah dites.
- Bahasa domain jelas: `WalkPlan`, `estimateActivity`, `assessTerrain`, `LatLng`.
- Format luar diterjemahkan di `infrastructure/` (Anti-Corruption Layer). Contohnya `lng,lat` milik
  OSRM tidak bocor keluar.
- Error konsisten: `{ error: { code, message } }`.

---

## 2. Temuan

| # | Temuan | Kenapa menyulitkan junior | Lokasi |
|---|---|---|---|
| T1 | **Dua file route untuk satu URL `/walk-plans`**: `walkPlans.ts` (estimate, terrain) dan `plans.ts` (simpan, riwayat, complete, progress) | Nama mirip, harus menebak endpoint ada di file mana | `routes/walkPlans.ts`, `routes/plans.ts` |
| T2 | **Konsep walk tersebar di 3 file domain**: jarak di `walk.ts`, kalori di `activity.ts`, trek di `terrain.ts` | Satu fitur estimasi membuka 3 file domain | `domain/walk.ts`, `activity.ts`, `terrain.ts` |
| T3 | **`domain/user.ts` berisi hal yang bukan user**: Profile, WalkPlan, progres harian, zona waktu Jakarta, dan semua interface repository | Nama file menyesatkan, dan isinya mencampur dua aggregate | `domain/user.ts` |
| T4 | **Interface + class + objek `deps` untuk setiap penyedia data**, padahal implementasinya cuma satu (`RouteProvider`, `ElevationProvider`, `TrailProvider`, 3 repository) | Untuk tahu kode mana yang benar-benar jalan, harus lompat dari interface ke class ke tempat `new`-nya | `domain/*`, `infrastructure/*`, `application/*` |
| T5 | **Aturan bisnis ada di application, bukan di domain**: "hanya pemilik", "hanya sekali selesai", "berat harus diisi" ditulis di `application/walkPlans.ts` | Domain jadi tipis dan aturan sulit ditemukan; ini justru kurang DDD | `application/walkPlans.ts` |
| T6 | **Cek jarak 200 m–15 km ditulis dua kali** | Kalau batasnya diubah, mudah lupa salah satu | `application/estimateWalk.ts`, `assessRouteTerrain.ts` |
| T7 | **Use case yang hanya meneruskan**: `register`, `getMe`, `updateProfile`, `listWalkPlans` cuma memanggil repository | Satu lompatan file tanpa manfaat | `application/account.ts`, `walkPlans.ts` |
| T8 | **Helper validasi ganda**: `trails.ts` punya `queryText` dan `queryNumber` sendiri, terpisah dari `validation.ts` | Dua cara validasi yang berbeda | `routes/trails.ts` |
| T9 | **Adapter NusaJalur terlalu rumit**: menebak 3–5 nama field per data (`pick(...)`) karena kontraknya belum pasti | 160 baris untuk memetakan satu daftar | `infrastructure/salmaTrailProvider.ts` |
| T10 | **Adapter gizi tidak ada**: response API Intakely diteruskan apa adanya, jadi format mereka bocor ke aplikasi kita | Tidak konsisten dengan fitur lain; melanggar Anti-Corruption Layer | `routes/nutrition.ts` |
| T11 | **Daftar endpoint ditulis di 5 tempat**: `root.ts`, `docs.ts`, `openapi.yaml`, `README.md`, `PANDUAN-INTEGRASI.md` | Mudah tidak sinkron, dan terasa bloated | berbagai file |
| T12 | **Folder dalam**: `src/interfaces/http/routes/…` sehingga import berbentuk `../../../domain/…` | Path panjang, sulit dibaca | `interfaces/http/` |
| T13 | **Nama yang membingungkan**: fungsi `priority()` di `config.ts` sebenarnya berarti "ambil env, wajib ada" | Nama tidak sesuai isi | `config.ts` |
| T14 | **HTTP client khusus IPv4** (`getJsonIpv4`, 25 baris) untuk masalah DNS saat STB lewat Windows ICS | Wajar, tapi mungkin sudah tidak perlu sejak STB pindah ke Wi-Fi hotspot | `openMeteoElevationProvider.ts` |

---

## 3. Prinsip: simpel tapi tetap DDD

DDD **tidak mewajibkan** interface, class, atau dependency injection. Yang wajib dijaga:

| Kaidah DDD | Tetap dijaga dengan cara |
|---|---|
| **Domain murni** (tanpa I/O) | `domain/` hanya berisi tipe dan fungsi biasa: tanpa `fetch`, Express, atau PocketBase |
| **Aturan bisnis di domain** | Aturan seperti "hanya pemilik", "hanya sekali", dan batas jarak dipindah ke fungsi domain |
| **Aggregate & batasnya** | Satu file domain per aggregate: `walk` (perhitungan), `walkPlan` (rencana dan progres), `account` (user dan profil) |
| **Ubiquitous language** | Nama file dan fungsi memakai istilah domain yang sama dengan makalah |
| **Anti-Corruption Layer** | Setiap layanan luar punya satu file di `infrastructure/` yang menerjemahkan formatnya, termasuk gizi (T10) |
| **Lapisan** | Tetap `domain` → `application` → `infrastructure` → `http`, dengan arah ketergantungan yang jelas |

Yang **disederhanakan** (praktik hexagonal yang opsional, bukan inti DDD):

- **Interface port dihapus.** `application` meng-import fungsi `infrastructure` secara langsung.
  Tukar penyedia tetap mudah, karena cukup mengganti isi satu file `infrastructure`.
- **Class dan `deps` diganti fungsi biasa.** State seperti cache token cukup berupa variabel di level
  modul.

### Aturan alur (pegangan tim)

```
http/routes/<fitur>.ts   validasi input → panggil SATU fungsi application → kirim JSON
application/<fitur>.ts   urutan langkah use case: ambil data (infrastructure) → aturan (domain) → simpan
domain/<aggregate>.ts    tipe + aturan bisnis + rumus. Murni, tanpa I/O
infrastructure/<luar>.ts bicara ke dunia luar (PocketBase, OSRM, API kelompok lain) + terjemahkan format
```

1. **Satu fitur = satu file per lapisan**, dengan nama yang sama (`walkPlans` di routes, application,
   dan domain). Pembaca tahu harus membuka file mana tanpa menebak.
2. **Route tidak berisi aturan bisnis.** Route hanya membaca dan memvalidasi input, memanggil
   application, lalu mengirim JSON.
3. **Pengecualian:** fitur yang hanya meneruskan data dari layanan luar tanpa aturan bisnis (trek
   NusaJalur, gizi Intakely) boleh dipanggil langsung dari route ke `infrastructure`.
4. **Tanpa interface atau class** kecuali benar-benar ada lebih dari satu implementasi.
5. **Satu file maksimal sekitar 200 baris.** Kalau lebih, pecah berdasarkan konsep domain, bukan
   berdasarkan jenis kode.

---

## 4. Struktur tujuan

```
src/
  server.ts                 start Express + daftar semua route (gabungan server.ts + app.ts)
  config.ts                 semua variabel lingkungan
  domain/
    errors.ts               DomainError + daftar kode
    walk.ts                 LatLng, batas jarak, aktivitas, kalori (BMR), data tubuh, penilaian trek  ← walk + activity + terrain
    walkPlan.ts             WalkPlan, aturan buat/selesai, progres harian, hari WIB          ← dari user.ts
    account.ts              User, Profile                                                     ← dari user.ts
    trail.ts                tipe Trail
  application/
    walk.ts                 estimateWalk, assessRouteTerrain                                 ← 2 file digabung
    walkPlans.ts            createWalkPlan, completeWalkPlan, progressToday
    account.ts              register, login (sisanya langsung ke repository)
  infrastructure/
    osrm.ts                 rute jalan kaki (OSRM)
    openMeteo.ts            elevasi (Open-Meteo)
    salma.ts                trek wisata (API NusaJalur)
    intakely.ts             gizi (API Intakely)                                        ← baru, dari routes/nutrition.ts
    jwt.ts                  buat dan cek token
    pocketbase.ts           klien PocketBase (login superuser, request)
    repositories.ts         fungsi simpan/baca: user, profile, walk plan
  http/
    errors.ts               ubah error jadi JSON + status HTTP
    middleware.ts           requireApiKey + requireUser                                      ← 2 file digabung
    validation.ts           semua helper validasi (body dan query)
    routes/
      system.ts             GET /, /health, /docs                                            ← root + health + docs
      walkPlans.ts          semua /walk-plans/* dan /progress/today                          ← walkPlans + plans
      account.ts            /auth/*, /me, /me/profile
      trails.ts             /trails
      nutrition.ts          /nutrition
```

**Hasilnya:** 31 → **25 file**. `bodyFromProfile` dipindah ke `domain/walk.ts` karena data tubuh
dipakai untuk menghitung kalori.

| Endpoint | File fitur sekarang | File fitur sesudah | Urutan sesudahnya |
|---|---|---|---|
| `POST /walk-plans/estimate` | 5 | **4** | routes/walkPlans → application/walk → domain/walk → infrastructure/osrm |
| `POST /walk-plans` | 9 | **8** | routes/walkPlans → application/walkPlans → domain/walkPlan → application/walk → domain/walk → osrm → repositories → pocketbase |

Jumlah file per alur hanya turun sedikit. **Manfaat utamanya ada di tempat lain:**

- **Tidak ada lagi lompatan tersembunyi.** Setiap `import` langsung menunjuk ke kode yang dijalankan;
  tidak ada interface, class, atau `deps`.
- **Nama file sesuai isinya.** Endpoint `/walk-plans` ada di `routes/walkPlans.ts`, dan WalkPlan ada di
  `domain/walkPlan.ts`, bukan di `user.ts`.
- **Aturan bisnis ada di satu tempat**, yaitu domain, bukan tersebar di application.
- **Polanya sama untuk setiap fitur:** routes → application → domain + infrastructure, dengan nama
  file yang sama di setiap lapisan.

### Contoh sebelum dan sesudah (ilustrasi)

Sebelum, `completeWalkPlan` di application memeriksa aturan sendiri dan memanggil repository lewat
`deps`:

```ts
// application/walkPlans.ts (sekarang)
export async function completeWalkPlan(deps: WalkPlanDeps, userId: string, planId: string) {
  const plan = await deps.walkPlans.findById(planId);
  if (!plan) throw new DomainError("WALK_PLAN_NOT_FOUND", "...");
  if (plan.userId !== userId) throw new DomainError("FORBIDDEN", "...");
  if (plan.status === "completed") throw new DomainError("WALK_PLAN_ALREADY_COMPLETED", "...");
  ...
}
```

Sesudah, aturannya ada di domain dan application cukup mengurutkan langkah:

```ts
// domain/walkPlan.ts — aturan aggregate WalkPlan (murni)
export function assertCanComplete(plan: WalkPlan | null, userId: string): asserts plan is WalkPlan {
  if (!plan) throw new DomainError("WALK_PLAN_NOT_FOUND", "Rencana jalan tidak ditemukan.");
  if (plan.userId !== userId) throw new DomainError("FORBIDDEN", "Kamu tidak punya akses ke rencana jalan ini.");
  if (plan.status === "completed") throw new DomainError("WALK_PLAN_ALREADY_COMPLETED", "Rencana jalan ini sudah selesai.");
}

// application/walkPlans.ts — urutan langkah use case
export async function completeWalkPlan(userId: string, planId: string) {
  const plan = await findWalkPlan(planId);   // infrastructure/repositories.ts
  assertCanComplete(plan, userId);           // domain/walkPlan.ts
  const walkPlan = await markWalkPlanCompleted(planId, new Date());
  return { walkPlan, progress: await progressToday(userId) };
}
```

---

## 5. Tahapan pengerjaan

Setiap tahap: **satu branch atau commit, typecheck, lalu uji dengan daftar cek di bagian 6.**
Tahap disusun dari risiko paling kecil. Response API **tidak boleh berubah**, supaya aplikasi dan
kelompok lain tidak rusak.

| Tahap | Isi | Menjawab temuan | Risiko |
|---|---|---|---|
| **0. Persiapan** | Buat branch `refactor/simplify-backend`. Simpan contoh response semua endpoint sekarang (daftar cek di bagian 6) | – | – |
| **1. Rapikan HTTP** | Gabung `plans.ts` ke `walkPlans.ts`. Gabung `root` + `health` + `docs` jadi `system.ts`. Gabung `apiKey` + `requireUser` jadi `middleware.ts`. Pindahkan `queryText`/`queryNumber` ke `validation.ts`. Ganti nama `priority()` jadi `env()` | T1, T8, T13 | Rendah |
| **2. Rapikan domain** | Gabung `walk` + `activity` + `terrain` jadi `domain/walk.ts`. Pecah `user.ts` jadi `account.ts` dan `walkPlan.ts`. Pindahkan aturan (pemilik, sekali selesai, berat wajib, batas jarak) ke fungsi domain | T2, T3, T5, T6 | Sedang |
| **3. Hapus lapisan perantara** | Interface + class + `deps` diganti fungsi biasa. Gabung `estimateWalk` + `assessRouteTerrain` jadi `application/walk.ts`. Use case yang hanya meneruskan dihapus; route langsung memanggil repository | T4, T7 | Sedang |
| **4. Integrasi luar** | Buat `infrastructure/intakely.ts` (terjemahkan format gizi Intakely). Sederhanakan `salma.ts` jadi pemetaan langsung setelah ada contoh response asli dari NusaJalur | T9, T10 | Sedang (format `/nutrition` bisa berubah, jadi cek aplikasi) |
| **5. Ratakan folder** | `interfaces/http/` → `http/`. Gabung `app.ts` ke `server.ts`. Uji ulang apakah `getJsonIpv4` masih perlu; kalau tidak, ganti dengan `fetch` biasa | T12, T14 | Rendah |
| **6. Dokumentasi** | `/api/docs` jadi satu-satunya daftar endpoint. `README.md` dipersingkat (arsitektur + cara menjalankan). Putuskan bersama tim apakah `openapi.yaml` dan `PANDUAN-INTEGRASI.md` masih wajib dikumpulkan; kalau tidak, hapus | T11 | Rendah |

### Status (8 Desember 2026)

Tahap 1–6 sudah dikerjakan di branch `refactor/backend`. Setiap tahap lolos typecheck dan uji
perbandingan response (HTTP dasar, 27 skenario end-to-end dengan layanan tiruan, 13 kasus
`/nutrition`). Yang berbeda dari rencana di bagian 4:

- Folder `interfaces/http/` dan `infrastructure/pocketbase/` **tetap dipakai**, tidak diratakan
  menjadi `http/`, `pocketbase.ts`, dan `repositories.ts`. Yang dikerjakan di tahap 5 hanya
  penggabungan `app.ts` ke `server.ts`.
- Adapter NusaJalur bernama `infrastructure/trailProvider.ts`, bukan `salma.ts`.
- `getJsonIpv4` di `openMeteo.ts` dipertahankan sampai `fetch` biasa terbukti jalan di STB.
- Penyederhanaan adapter NusaJalur (tahap 4) **belum dikerjakan**: menunggu contoh response asli.
- Tahap 6: `openapi.yaml` disimpan, `PANDUAN-INTEGRASI.md` dipersingkat (860 → ±250 baris),
  `README.md` diperbarui sesuai struktur baru, dan `/api/docs` menjadi rujukan utama daftar endpoint.

---

## 6. Daftar cek setiap tahap

Jalankan typecheck dan `npm run dev` di `backend/core-service`, lalu cek semua endpoint ini. Response
harus **sama** dengan yang disimpan di tahap 0.

| Endpoint | Yang dicek |
|---|---|
| `GET /api/`, `/api/health`, `/api/docs` | Status 200 |
| `POST /api/walk-plans/estimate` | Jarak, 3 aktivitas, `route`; `422` untuk jarak < 200 m |
| `POST /api/walk-plans/terrain` | `terrain.level` |
| `GET /api/trails`, `/api/nutrition?q=tempeh` | 200, atau `503` kalau layanan kelompok lain mati |
| `POST /api/auth/register`, `/api/auth/login` | Dapat `token`; `409` untuk email ganda, `401` untuk sandi salah |
| `GET /api/me`, `PUT /api/me/profile` | Profil terbaca dan tersimpan |
| `POST /api/walk-plans`, `GET /api/walk-plans` | Rencana tersimpan dan muncul di riwayat; `422 PROFILE_INCOMPLETE` kalau berat kosong |
| `PATCH /api/walk-plans/{id}/complete` | Progres bertambah; `409` kalau diulang; `403` untuk rencana milik orang lain |
| `GET /api/progress/today` | Angka sesuai rencana yang sudah selesai |
| Tanpa `X-API-Key` atau token | `401` |

Terakhir, buka aplikasi FullyFilled dan coba alur utama: login → Sekitar → rute → simpan → selesai →
progres.

---

## 7. Yang tidak diubah

- Bentuk URL, request, dan response API.
- Docker Compose, gateway Nginx, PocketBase, dan migration database.
- Rumus perhitungan (MET, BMR Mifflin-St Jeor, ambang landai/berbukit).

## 8. Keputusan yang perlu dibuat tim

1. Apakah `openapi.yaml` dan `PANDUAN-INTEGRASI.md` masih wajib dikumpulkan, atau cukup `/api/docs`?
2. Bolehkah format `/nutrition` diubah ke format FullyFilled (tahap 4)? Kalau ya, aplikasi (`src/`)
   perlu ikut disesuaikan.
3. Kapan refactor dikerjakan: sebelum atau sesudah pengumpulan akhir (13 Desember 2026)? Saran saya:
   tahap 1 dulu karena risikonya kecil, lalu tahap berikutnya hanya kalau waktunya cukup.

Sesuai aturan kerja kita, kode untuk setiap tahap dikirim di chat beserta langkahnya, kecuali kamu
mengizinkan saya menulis langsung untuk tahap itu.
