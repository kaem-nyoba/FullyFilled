# FullyFilled Core Service (inggrisbng2)

Microservice inti aplikasi **FullyFilled** untuk Tugas Besar II3160 TST × II3140 PWAM.
Tema: **Health & Wellbeing**, membantu pengguna mencapai target berat badan lewat rencana jalan kaki
sehat. Service ini menghitung **rute jalan kaki**, **durasi, pace, dan kalori** untuk jalan santai,
lari pelan, dan lari sedang, **rekomendasi trek** dari data elevasi, menyimpan **akun, rencana jalan,
dan progres target harian**, serta meneruskan data **gizi** dan **trek wisata** dari kelompok lain.

| | |
|---|---|
| **Base URL** | `https://inggrisbng2.stei.site/api` |
| **Health check** | `https://inggrisbng2.stei.site/api/health` |
| **Dokumentasi API** | [`/api/docs`](https://inggrisbng2.stei.site/api/docs): semua endpoint beserta input dan output |
| **Panduan integrasi** | [`PANDUAN-INTEGRASI.md`](PANDUAN-INTEGRASI.md): cara memakai API ini untuk kelompok lain |
| **Kontrak OpenAPI** | [`openapi.yaml`](openapi.yaml) (OpenAPI 3.0.3) |
| **Repositori** | Monorepo FullyFilled: aplikasi Expo di root, backend di folder `backend/` |
| **Deploy** | STB (Armbian, ARM64) dengan Docker Compose, akses publik lewat Cloudflare Tunnel |

---

## 1. Arsitektur

```
 📱 Aplikasi FullyFilled (Expo)          🌐 Kelompok lain (X-API-Key)
              │                                    │
              └──────────────┬─────────────────────┘
                             ▼  HTTPS
                  Cloudflare (inggrisbng2.stei.site)
                             │  Cloudflare Tunnel (cloudflared, service sistem di STB)
                             ▼  http://localhost:80
 ┌──────────────────────── STB · Docker Compose (project "fullyfilled") ───────────────────────┐
 │                                                                                              │
 │  gateway (Nginx 1.28)          core-service (Express 5 + TypeScript)      pocketbase (0.40)  │
 │  127.0.0.1:80 ─────────────▶   :3000 (internal saja)  ──────────────────▶  :8090 (internal)  │
 │  · rate limit 10 r/s/IP        · logika domain (DDD)                       · database        │
 │  · hanya /api/ diteruskan      · validasi, auth API key                    · volume pb-data  │
 │  · error JSON seragam          │                                           · admin UI hanya  │
 │                                ├──▶ OSRM publik (rute jalan kaki)            lewat SSH tunnel│
 │                                ├──▶ Open-Meteo (elevasi)                                     │
 │                                ├──▶ API Intakely kelompok Dani (gizi)                        │
 │                                └──▶ API NusaJalur kelompok Salma (wisata jalan kaki)         │
 └──────────────────────────────────────────────────────────────────────────────────────────────┘
```

| Kontainer | Image / build | Port | Batas sumber daya | Fungsi |
|---|---|---|---|---|
| `gateway` | `nginx:1.28-alpine` | `127.0.0.1:80` | 64 MB, 0,25 CPU | Satu-satunya pintu masuk, rate limit, error JSON |
| `core-service` | `./core-service` (Node 22 Alpine, multi-stage) | internal `3000` | 256 MB, 0,5 CPU | Logika domain dan API |
| `pocketbase` | `./pocketbase` (PocketBase 0.40.6) | `127.0.0.1:8093` (admin) | 128 MB, 0,25 CPU | Database |

Semua kontainer memakai `restart: unless-stopped`. Port hanya dibuka di `127.0.0.1`, sehingga dari luar
STB hanya bisa diakses lewat Cloudflare Tunnel. Rahasia (API key, password) ada di `.env` yang tidak
di-commit.

### Alur satu request

```
POST /api/walk-plans/estimate
  → Cloudflare → cloudflared → gateway (cek rate limit)
  → core-service: cek X-API-Key → validasi body
  → OSRM: hitung jalur jalan kaki dan jarak (urutan koordinat lng,lat)
  → domain: untuk walk/jog/run hitung durasi, pace, dan kalori
  → response JSON

POST /api/walk-plans/terrain
  → … sama sampai validasi body
  → OSRM: garis rute → ambil maksimal 100 titik merata
  → Open-Meteo: ketinggian tiap titik (1 request)
  → domain: total naik + turun per km → landai / sedang / berbukit
  → response JSON
```

---

## 2. Rancangan DDD di kode

```
core-service/src/
  server.ts              menyalakan Express dan mendaftarkan semua route
  config.ts              variabel lingkungan
  domain/                aturan bisnis; tidak kenal Express, PocketBase, atau API luar
    walk.ts              LatLng, aturan jarak (checkRoute), aktivitas + kalori (BMR), penilaian trek
    walkPlan.ts          WalkPlan, aturan buat/selesai, progres harian (WIB)
    account.ts           User, Profile
    trail.ts             model TourPlace (lokasi wisata) dan Trail (rute terukur)
    errors.ts            DomainError dan daftar kode error
  application/           use case: menggabungkan aturan domain dengan data dari infrastructure
    walk.ts              estimateWalk, assessRouteTerrain
    walkPlans.ts         createWalkPlan, completeWalkPlan, progressToday
    account.ts           register, login, getMe
  infrastructure/        adapter ke luar (Anti-Corruption Layer)
    osrm.ts              rute jalan kaki (OSRM)
    openMeteo.ts         elevasi (Open-Meteo)
    intakely.ts          gizi (API kelompok Dani)
    trailProvider.ts     wisata jalan kaki (API kelompok Salma)
    jwt.ts               membuat dan memeriksa token login
    pocketbase/          klien PocketBase + fungsi simpan/baca user, profil, rencana jalan
  interfaces/http/       Express: middleware (API key, login), validasi, format error
    routes/              system, walkPlans, account, nutrition, trails
```

**Alur kode selalu sama:** `routes` → `application` → `domain` + `infrastructure`. Fitur yang hanya
meneruskan data (gizi, trek wisata, ubah profil, riwayat rencana) memanggil `infrastructure` langsung
dari route. Setiap import menunjuk langsung ke kode yang dijalankan, tanpa interface atau class
perantara.

**Aturan bisnis ada di domain**, misalnya `checkRoute` (jarak 0,2–15 km), `weightForPlan` (berat wajib
diisi sebelum membuat rencana), dan `checkCanComplete` (hanya pemilik, hanya sekali). Lapisan `domain/`
tidak bergantung pada Express, PocketBase, atau layanan luar.

**Anti-Corruption Layer:** setiap layanan luar punya satu file adapter yang menerjemahkan format mereka
ke model kita, misalnya OSRM (`lng,lat`, `distance`) menjadi `{ lat, lng }` dan `distanceM`, Salma
(`lon`, snake_case) menjadi `TourPlace` dan `Trail`. Kalau penyedia berubah, cukup satu file adapter yang diubah.

Padanan istilah makalah DDD dengan kode:

| Makalah | Kode |
|---|---|
| Rencana Jalan | `WalkPlan` (`domain/walkPlan.ts`) |
| Kalkulator Kalori | `estimateActivity`, `bmrKcalPerDay` |
| Jenis Aktivitas | `ActivityProfile` (`walk`, `jog`, `run`) |
| Penilaian Trek | `assessTerrain` |
| Progres Harian | `DailyProgress`, `summarizeProgress` |
| Penyedia Rute | `walkingRoute` (`infrastructure/osrm.ts`) |
| Penyedia Elevasi | `elevations` (`infrastructure/openMeteo.ts`) |
| Koordinat | `LatLng` |
| Jalan Selesai | `completeWalkPlan`, dengan aturan `checkCanComplete` |

### Aturan perhitungan

**Aktivitas** (Compendium of Physical Activities, Ainsworth dkk., 2011). Durasi = jarak ÷ kecepatan,
pace = 60 ÷ kecepatan (menit/km).

| Aktivitas | Kecepatan | Pace | MET |
|---|---|---|---|
| `walk` Jalan santai | 4,8 km/jam | 12,5 menit/km | 3,5 |
| `jog` Lari pelan | 8,0 km/jam | 7,5 menit/km | 8,3 |
| `run` Lari sedang | 9,7 km/jam | 6,2 menit/km | 9,8 |

**Kalori** memakai *corrected MET*: MET dikalikan metabolisme istirahat orang itu sendiri.

```
BMR pria   = 10 × berat + 6,25 × tinggi − 5 × umur + 5      (Mifflin-St Jeor, kkal/hari)
BMR wanita = 10 × berat + 6,25 × tinggi − 5 × umur − 161
kalori     = MET × (BMR ÷ 24) × durasi (jam)
```

- `heightCm`, `ageYears`, `sex` opsional, tetapi dikirim **ketiganya atau tidak sama sekali**.
- Tanpa data itu dipakai template **pria, 170 cm, 25 tahun** dengan berat asli
  (`calorieMethod: "standard"`). Dengan data itu: `"personalized"`.
- **Privasi:** data tubuh hanya dipakai untuk menghitung. Tidak disimpan dan tidak dicatat di log.

**Rekomendasi trek.** Elevasi maksimal 100 titik rute (tersebar merata) diambil dari Open-Meteo.
Naik-turun per km = (total naik + total turun) ÷ jarak km. Satu angka ini mencerminkan seberapa
sering dan seberapa tinggi elevasi berubah dibanding jaraknya.

| Level | Naik-turun per km | Direkomendasikan |
|---|---|---|
| `flat` Landai | ≤ 20 m | ✅ |
| `moderate` Sedang | ≤ 40 m | ❌ |
| `hilly` Berbukit | > 40 m | ❌ |

---

## 3. Endpoint

Daftar semua endpoint beserta contoh input dan output ada di
**[`/api/docs`](https://inggrisbng2.stei.site/api/docs)** (JSON, dibuat langsung oleh server, jadi
selalu sesuai kode yang berjalan). Ringkasnya ada 13 endpoint: cek kesehatan, estimasi rute dan
kalori, penilaian trek, gizi, trek wisata, akun (daftar, masuk, profil), rencana jalan (simpan,
riwayat, tandai selesai), dan progres harian. `GET /api` berisi daftar singkat endpoint.

**Autentikasi pengguna:** `POST /auth/login` mengembalikan `{ token, expiresIn, user }`. Kirim token
di header `Authorization: Bearer <token>` (berlaku 7 hari). Kata sandi disimpan ter-hash oleh
PocketBase, token dibuat core-service (JWT HS256). Data pengguna hanya bisa dibaca dan diubah oleh
pemiliknya: rencana milik orang lain dijawab `403 FORBIDDEN`.

---

## 4. Cara mendapat akses

1. **Minta API key** ke kelompok inggrisbng2 (lewat kontak di API Registry kelas). Setiap kelompok
   mendapat **satu kunci sendiri**, sehingga mudah dicabut bila disalahgunakan.
2. Kirim kunci di header **`X-API-Key`** pada setiap request ke endpoint yang membutuhkannya.
3. **Batas pemanggilan:** 10 request/detik per IP, toleransi lonjakan 20. Kelebihan dijawab
   `429 TOO_MANY_REQUESTS`.
4. `GET /api`, `/api/health`, dan `/api/docs` terbuka tanpa kunci.
5. **Kunci uji untuk penilai dan kelompok lain** tidak ditulis di README (repositori ini publik).
   Kunci uji diberikan lewat pengumpulan Edunex dan API Registry kelas. Akun uji pengguna:
   `demo@fullyfilled.app` / `Demo1234` (data uji saja).

Format error selalu sama, baik dari gateway maupun dari core-service:

```json
{ "error": { "code": "ROUTE_NOT_FOUND", "message": "Rute jalan kaki ke tujuan ini tidak tersedia." } }
```

`code` tetap dan cocok dibaca program, `message` berbahasa Indonesia untuk ditampilkan ke pengguna.
Error validasi menambahkan `details` per field. Daftar lengkap kode error ada di
[`PANDUAN-INTEGRASI.md`](PANDUAN-INTEGRASI.md#6-kode-error).

---

## 5. Menjalankan sendiri

Prasyarat: Docker dan Docker Compose.

```bash
cd backend
cp .env.example .env        # lalu isi API_KEYS dengan kunci acak
docker compose up -d --build
curl -i http://localhost/api/health
```

Di STB, repo di-clone ke `/opt/FullyFilled`, lalu perintah yang sama dijalankan di `backend/`.
Update: `git pull` lalu `docker compose up -d --build`.

Catatan jaringan STB: saat STB mendapat internet lewat Windows Internet Connection Sharing, DNS-nya
(`192.168.137.1`) salah menjawab pertanyaan IPv6 untuk nama tanpa IPv6. Karena itu unduhan PocketBase
di Dockerfile memakai `wget -4`, dan adapter Open-Meteo memanggil lewat IPv4 saja.

### Backup database

Data PocketBase ada di volume `pb-data` (`/pb/pb_data` di kontainer). Salin ke STB secara berkala,
misalnya sekali sehari atau sebelum update, dari folder `backend/`:

```bash
docker compose cp pocketbase:/pb/pb_data ./backup/pb_data-$(date +%F)
```

Untuk memulihkan, matikan dulu kontainernya (`docker compose stop pocketbase`), salin balik folder
backup ke `/pb/pb_data` dengan `docker compose cp`, lalu `docker compose start pocketbase`. Pantau
beban STB dengan `docker stats` dan `free -h`. Database hanya berisi data uji.

---

## 6. Integrasi dengan kelompok lain

| Arah | Kelompok | Data | Status |
|---|---|---|---|
| Kami memakai | Kelompok Salma | `GET /public/destinations-nearby` dan `GET /public/measured-trails` (X-API-Key): lokasi wisata jalan kaki di sekitar + rute wisata terukur, dipakai di tab Sekitar → Wisata | ✅ Terhubung |
| Kami memakai | Kelompok Dani | `GET /api/v1/ingredients` (partner key): info gizi bahan makanan | ✅ Terhubung |
| Kami menyediakan | Semua kelompok | `POST /walk-plans/estimate`: rute, pace, dan kalori jalan/lari | ✅ Tersedia |
| Kami menyediakan | Semua kelompok | `POST /walk-plans/terrain`: rekomendasi trek dari elevasi | ✅ Tersedia |

### Kesepakatan tertulis

| | Kelompok Salma (NusaJalur) | Kelompok Dani (Intakely) |
|---|---|---|
| **Base URL** | `https://matchabaobei.stei.fun/api/v1` | `https://jensenhuang.stei.fun` |
| **Endpoint yang dipakai** | `GET /public/destinations-nearby`, `GET /public/measured-trails` | `GET /api/v1/ingredients?q=` |
| **Format data** | JSON; kita ubah ke `{ places, trails }` (camelCase, meter, `lat`/`lng`) | JSON gizi USDA per 100 g; kita ubah ke `{ source, items[].per100g }` |
| **Autentikasi** | Header `X-API-Key` (kunci dari Salma, di `.env`) | Header `X-API-Key` (partner key dari Dani, di `.env`) |
| **Batas pemanggilan** | 10 request/detik per kunci | 10 request/detik per kunci |
| **Kalau gagal** | `503 TRAILS_UNAVAILABLE`, fitur lain tetap jalan | `503 NUTRITION_UNAVAILABLE`, fitur lain tetap jalan |
| **Kontak** | Kelompok `matchabaobei`, lewat API Registry kelas | Kelompok `jensenhuang`, lewat API Registry kelas |

Untuk kelompok yang memakai API kita, kesepakatannya ada di
[`PANDUAN-INTEGRASI.md`](PANDUAN-INTEGRASI.md): batas 10 request/detik per IP (lonjakan 20), satu
API key per kelompok, kontak `inggrisbng2` lewat API Registry kelas.

**API kelompok Salma** (NusaJalur, `https://matchabaobei.stei.fun/api/v1`). Endpoint kita
`GET /api/trails?lat=&lng=&radiusM=&minKcal=&maxKcal=` memanggil dua endpoint publik Salma secara
bersamaan dengan header `X-API-Key` (`SALMA_API_KEY` di `.env`): `/public/destinations-nearby`
(lokasi wisata di sekitar) dan `/public/measured-trails` (rute wisata terukur). Adapter
`infrastructure/trailProvider.ts` menerjemahkan jawabannya ke `{ places, trails }` (camelCase, meter,
`lng`). Server Salma kadang menjawab `502`, jadi dicoba ulang sekali. Bila server Salma mati atau kunci
belum diatur, `/trails` menjawab `503 TRAILS_UNAVAILABLE` dan fitur lain tetap jalan. Setiap
pemanggilan dicatat di log core-service dengan awalan `[salma]` (tanpa kunci).

**API kelompok Dani** (Intakely, `https://jensenhuang.stei.fun`). Server kita memanggil
`GET /api/v1/ingredients` dengan partner key (`INTAKELY_PARTNER_KEY` di `.env`). Adapter
`infrastructure/intakely.ts` menerjemahkan jawabannya ke format gizi kita (per 100 g; `null` bila data
tidak ada). Bila server Dani mati atau kunci belum diatur, `/nutrition` menjawab
`503 NUTRITION_UNAVAILABLE`. Setiap pemanggilan dicatat dengan awalan `[intakely]`.

---

## 7. Atribusi data

- Rute jalan kaki: [OSRM](https://project-osrm.org) di `routing.openstreetmap.de`, data
  © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL).
- Elevasi: [Open-Meteo.com](https://open-meteo.com) Elevation API (Copernicus DEM GLO-90),
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Nilai MET: Ainsworth BE dkk. (2011), *Compendium of Physical Activities*, Medicine & Science in
  Sports & Exercise 43(8).
- Rumus BMR: Mifflin MD, St Jeor ST dkk. (1990), American Journal of Clinical Nutrition 51(2).
