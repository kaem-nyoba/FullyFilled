# Panduan Integrasi API FullyFilled (inggrisbng2)

Panduan ini untuk **kelompok lain** yang ingin memakai API FullyFilled di aplikasi atau backend mereka.
Isinya: cara mendapat akses, aturan umum, semua endpoint beserta contoh request dan response, daftar
error, contoh kode (cURL, JavaScript, Python), dan tips menghadapi masalah.

| | |
|---|---|
| **Base URL** | `https://inggrisbng2.stei.site/api` |
| **Cek hidup** | `GET https://inggrisbng2.stei.site/api/health` |
| **Daftar endpoint (live)** | `GET https://inggrisbng2.stei.site/api/` |
| **Format** | JSON (`Content-Type: application/json`) |
| **Autentikasi** | Header `X-API-Key` (wajib), ditambah `Authorization: Bearer <JWT>` untuk data pengguna |
| **Batas pemanggilan** | 10 request/detik per IP, toleransi lonjakan 20 |
| **Kontak** | Kelompok inggrisbng2 (FullyFilled), lewat API Registry kelas |

---

## Daftar isi

1. [Apa yang bisa kamu dapat dari API ini](#1-apa-yang-bisa-kamu-dapat-dari-api-ini)
2. [Mulai cepat (5 menit)](#2-mulai-cepat-5-menit)
3. [Mendapatkan API key](#3-mendapatkan-api-key)
4. [Aturan umum](#4-aturan-umum)
5. [Endpoint publik (cukup API key)](#5-endpoint-publik-cukup-api-key)
6. [Endpoint akun pengguna (API key + JWT)](#6-endpoint-akun-pengguna-api-key--jwt)
7. [Format error dan daftar kode](#7-format-error-dan-daftar-kode)
8. [Contoh kode lengkap](#8-contoh-kode-lengkap)
9. [Resep integrasi](#9-resep-integrasi)
10. [Praktik yang disarankan](#10-praktik-yang-disarankan)
11. [Troubleshooting](#11-troubleshooting)
12. [Cara perhitungan](#12-cara-perhitungan)
13. [Atribusi data](#13-atribusi-data)

---

## 1. Apa yang bisa kamu dapat dari API ini

FullyFilled adalah layanan **Health & Wellbeing** untuk rencana jalan kaki sehat. Yang paling berguna untuk
kelompok lain:

| Fitur | Endpoint | Kegunaan di aplikasimu |
|---|---|---|
| **Estimasi rute, durasi, pace, kalori** | `POST /walk-plans/estimate` | Dari titik A ke B: jarak jalan kaki, garis rute (GeoJSON) untuk peta, dan berapa menit serta berapa kalori untuk jalan santai, lari pelan, dan lari sedang |
| **Rekomendasi trek** | `POST /walk-plans/terrain` | Apakah rute A ke B landai, sedang, atau berbukit (dari data elevasi) |
| **Akun dan progres** | `/auth/*`, `/me`, `/walk-plans`, `/progress/today` | Menyimpan rencana jalan per pengguna dan melihat progres harian (biasanya dipakai aplikasi FullyFilled sendiri) |

Contoh pemakaian: aplikasi peta/tempat bisa menampilkan "±28 menit jalan, ±111 kkal" di samping setiap
taman; aplikasi gizi bisa menyarankan "bakar kalori makan siangmu dengan jalan ke tempat X".

---

## 2. Mulai cepat (5 menit)

**Langkah 1.** Pastikan server hidup (tanpa kunci):

```bash
curl -i https://inggrisbng2.stei.site/api/health
```

```json
{ "status": "ok", "service": "fullyfilled-core", "database": "ok", "time": "2026-11-23T08:00:00.000Z" }
```

**Langkah 2.** Minta API key ke kelompok inggrisbng2 (lihat [bagian 3](#3-mendapatkan-api-key)).

**Langkah 3.** Panggil endpoint utama:

```bash
curl -X POST https://inggrisbng2.stei.site/api/walk-plans/estimate \
  -H "Content-Type: application/json" \
  -H "X-API-Key: <API_KEY_KELOMPOKMU>" \
  -d '{
        "origin":      { "lat": -6.8915, "lng": 107.6098 },
        "destination": { "lat": -6.9025, "lng": 107.6186 },
        "weightKg": 68
      }'
```

Selesai. Kalau response berisi `distanceM` dan `activities`, integrasimu sudah jalan.

> **Pengguna Windows PowerShell:** `curl` di PowerShell adalah alias `Invoke-WebRequest`. Pakai
> `curl.exe` atau contoh `Invoke-RestMethod` di [bagian 8](#8-contoh-kode-lengkap).

---

## 3. Mendapatkan API key

1. Hubungi kelompok **inggrisbng2** lewat kontak di API Registry kelas. Sebutkan nama kelompokmu dan
   fitur yang akan dipakai.
2. Kamu mendapat **satu kunci khusus untuk kelompokmu**. Kunci ini tercatat atas nama kelompokmu di log
   server, dan bisa dicabut sendiri tanpa mengganggu kelompok lain.
3. Kirim kunci di header **`X-API-Key`** pada **setiap** request, kecuali `/health` dan `/`.

**Jaga kunci tetap rahasia:**

- Jangan commit kunci ke repositori (pakai `.env` dan masukkan ke `.gitignore`).
- Sebaiknya panggil API ini **dari backend-mu**, bukan langsung dari aplikasi/browser, supaya kunci tidak
  bisa dilihat pengguna.
- Kalau kunci bocor, kabari kami untuk diganti.

---

## 4. Aturan umum

### Header

| Header | Kapan | Contoh |
|---|---|---|
| `Content-Type: application/json` | Setiap request yang punya body (POST, PUT) | |
| `X-API-Key` | Semua endpoint kecuali `/health` dan `/` | `X-API-Key: abc123...` |
| `Authorization` | Endpoint akun pengguna saja | `Authorization: Bearer eyJhbGciOi...` |

### Konvensi data

- **Nama field** memakai bahasa Inggris, `camelCase`.
- **Satuan** ada di akhir nama field: `distanceM` (meter), `durationMin` (menit), `weightKg`,
  `heightCm`, `caloriesKcal`, `speedKmh`, `paceMinPerKm`.
- **Koordinat** selalu objek `{ "lat": ..., "lng": ... }` (latitude dulu).
  Satu-satunya pengecualian: `route.geometry` memakai **GeoJSON**, yang urutannya `[lng, lat]`.
- **Waktu** memakai ISO 8601 UTC, misalnya `2026-11-23T08:00:00.000Z`.
- **Kode error** (`code`) memakai `UPPER_SNAKE_CASE` dan tetap, cocok untuk dibaca program.
  **Pesan** (`message`) berbahasa Indonesia dan boleh langsung ditampilkan ke pengguna.

### Batas pemanggilan (rate limit)

- **10 request/detik per IP**, dengan toleransi lonjakan sampai **20 request**.
- Kelebihan dijawab `429 TOO_MANY_REQUESTS`. Tunggu sebentar (±1 detik) lalu coba lagi.
- Ukuran body maksimal **100 KB**.
- Satu request ditunggu maksimal **15 detik** oleh gateway.

### CORS

API mengizinkan pemanggilan dari browser (`Access-Control-Allow-Origin: *`) dengan header
`Content-Type`, `X-API-Key`, dan `Authorization`. Tetapi ingat: memanggil dari browser berarti API key
terlihat oleh pengguna. Untuk produksi, panggil dari backend.

### Ketersediaan

Server berjalan di STB kelompok kami dan dibuka lewat Cloudflare Tunnel. Kalau STB mati atau tunnel
terputus, Cloudflare menjawab dengan halaman error (misalnya `error code: 1033` atau `502`) yang
**bukan JSON**. Lihat [Troubleshooting](#11-troubleshooting) untuk cara menanganinya.

---

## 5. Endpoint publik (cukup API key)

### 5.1 `GET /health`: cek kesehatan service

Tanpa autentikasi.

| Status | Arti |
|---|---|
| `200` | Service dan database sehat (`status: "ok"`) |
| `503` | Service hidup, database terganggu (`status: "degraded"`, `database: "down"`) |

```json
{ "status": "ok", "service": "fullyfilled-core", "database": "ok", "time": "2026-11-23T08:00:00.000Z" }
```

Catatan: endpoint publik `/walk-plans/estimate` dan `/walk-plans/terrain` **tidak memakai database**,
jadi tetap bisa dipakai walaupun `/health` menjawab `degraded`.

### 5.2 `GET /`: daftar endpoint

Tanpa autentikasi. Mengembalikan nama service, versi, link dokumentasi, dan daftar endpoint.

### 5.3 `POST /walk-plans/estimate`: rute, durasi, pace, dan kalori

**Endpoint utama untuk integrasi.** Tidak menyimpan apa pun.

**Request body**

| Field | Tipe | Wajib | Batas | Keterangan |
|---|---|---|---|---|
| `origin` | `{ lat, lng }` | ✅ | lat −90..90, lng −180..180 | Titik awal |
| `destination` | `{ lat, lng }` | ✅ | sama | Titik tujuan |
| `weightKg` | number | ✅ | 20..300 | Berat badan (kg) |
| `heightCm` | number | ⚪ | 100..250 | Tinggi badan (cm) |
| `ageYears` | number | ⚪ | 13..100 | Umur (tahun) |
| `sex` | `"male"` \| `"female"` | ⚪ | | Untuk rumus BMR |

> ⚠️ `heightCm`, `ageYears`, dan `sex` dikirim **ketiganya sekaligus atau tidak sama sekali**. Kalau
> hanya sebagian, dijawab `400 VALIDATION_ERROR` dengan field yang kurang.

Jarak rute harus **200 m sampai 15 km**. Di luar itu dijawab `422 ROUTE_NOT_FOUND`.

**Contoh 1: tanpa data tubuh** (memakai template pria, 170 cm, 25 tahun)

```json
{
  "origin":      { "lat": -6.8915, "lng": 107.6098 },
  "destination": { "lat": -6.9025, "lng": 107.6186 },
  "weightKg": 68
}
```

**Contoh 2: dengan data tubuh** (kalori lebih akurat)

```json
{
  "origin":      { "lat": -6.8915, "lng": 107.6098 },
  "destination": { "lat": -6.9025, "lng": 107.6186 },
  "weightKg": 68,
  "heightCm": 160,
  "ageYears": 21,
  "sex": "female"
}
```

**Response `200`**

```json
{
  "distanceM": 2258,
  "durationMin": 28,
  "estimatedCaloriesKcal": 111,
  "calorieMethod": "standard",
  "activities": [
    { "activity": "walk", "label": "Jalan santai", "speedKmh": 4.8, "paceMinPerKm": 12.5, "durationMin": 28, "caloriesKcal": 111 },
    { "activity": "jog",  "label": "Lari pelan",   "speedKmh": 8,   "paceMinPerKm": 7.5,  "durationMin": 17, "caloriesKcal": 158 },
    { "activity": "run",  "label": "Lari sedang",  "speedKmh": 9.7, "paceMinPerKm": 6.2,  "durationMin": 14, "caloriesKcal": 154 }
  ],
  "route": {
    "provider": "osrm",
    "geometry": {
      "type": "LineString",
      "coordinates": [[107.609759, -6.891502], [107.6101, -6.8921], [107.618599, -6.902237]]
    }
  }
}
```

| Field | Arti |
|---|---|
| `distanceM` | Jarak jalan kaki sebenarnya mengikuti jalan (bukan garis lurus), meter |
| `activities` | Selalu 3 item dengan urutan tetap: `walk`, `jog`, `run` |
| `activities[].label` | Nama aktivitas siap tampil (bahasa Indonesia) |
| `activities[].paceMinPerKm` | Menit per kilometer |
| `calorieMethod` | `"personalized"` bila data tubuh dikirim, `"standard"` bila memakai template |
| `durationMin`, `estimatedCaloriesKcal` | Sama dengan nilai `walk`. Field lama, boleh diabaikan |
| `route.geometry` | GeoJSON `LineString`, urutan `[lng, lat]`, bisa langsung digambar di peta |

**Error yang mungkin:** `400`, `401`, `422 ROUTE_NOT_FOUND`, `429`, `503 ROUTING_UNAVAILABLE`.

**Privasi:** berat, tinggi, umur, dan jenis kelamin hanya dipakai untuk menghitung. Tidak disimpan dan
tidak dicatat di log.

### 5.4 `POST /walk-plans/terrain`: rekomendasi trek

Menilai apakah rute jalan kaki dari A ke B landai (cocok untuk trek santai) atau berbukit.

**Request body**

| Field | Tipe | Wajib |
|---|---|---|
| `origin` | `{ lat, lng }` | ✅ |
| `destination` | `{ lat, lng }` | ✅ |

```json
{ "origin": { "lat": -6.9218, "lng": 107.6070 }, "destination": { "lat": -6.9175, "lng": 107.6095 } }
```

**Response `200`**

```json
{
  "distanceM": 845,
  "terrain": {
    "level": "flat",
    "label": "Landai",
    "recommended": true,
    "elevationGainM": 8,
    "elevationLossM": 4,
    "elevationChangePerKm": 14.2,
    "source": "open-meteo"
  }
}
```

| `level` | `label` | Naik-turun per km | `recommended` |
|---|---|---|---|
| `flat` | Landai | ≤ 20 m | `true` |
| `moderate` | Sedang | ≤ 40 m | `false` |
| `hilly` | Berbukit | > 40 m | `false` |

**Error yang mungkin:** `400`, `401`, `422 ROUTE_NOT_FOUND`, `429`, `503 ROUTING_UNAVAILABLE`,
`503 ELEVATION_UNAVAILABLE`.

Endpoint ini memanggil dua layanan luar (rute dan elevasi), jadi bisa sedikit lebih lambat dari
`/estimate` (biasanya 1–3 detik).

### 5.5 `GET /nutrition?q=<nama makanan>`: info gizi (proxy)

Meneruskan pencarian ke API Intakely milik kelompok Dani (data USDA, per 100 g). Parameter `q` dalam
bahasa Inggris, 1–100 karakter, misalnya `?q=tempeh`. Response adalah response asli Intakely.

Endpoint ini terutama untuk aplikasi FullyFilled sendiri. **Kalau kelompokmu butuh data gizi, lebih baik
langsung pakai API kelompok Dani.** Bila layanan mereka tidak tersedia, dijawab
`503 NUTRITION_UNAVAILABLE`.

### 5.6 `GET /trails`: trek wisata jalan kaki (proxy)

Meneruskan pencarian ke `GET /api/v1/trails` milik kelompok Salma, lalu menerjemahkannya ke format
FullyFilled (camelCase, meter, `lng`). Query opsional: `theme`, `city`, `maxDurationMin` (1..600),
serta `lat` dan `lng` (berdua) untuk mengisi `distanceFromUserM`.

```json
{
  "total": 1,
  "trails": [
    {
      "id": "t1", "name": "Jelajah Braga", "theme": "heritage", "city": "Bandung", "description": null,
      "distanceM": 2400, "durationMin": 35, "steps": 3200, "caloriesKcal": 140, "priceIdr": 25000,
      "distanceFromUserM": 1200, "curatorName": "Nama Kurator", "start": { "lat": -6.9175, "lng": 107.6095 }
    }
  ]
}
```

Field yang tidak diberikan kelompok Salma bernilai `null`. Kalau kelompokmu butuh fitur trek lengkap
(detail, harga, pass, check-in), lebih baik langsung pakai API kelompok Salma. Bila layanan mereka tidak
tersedia, dijawab `503 TRAILS_UNAVAILABLE`.

---

## 6. Endpoint akun pengguna (API key + JWT)

Endpoint ini menyimpan data per pengguna. Biasanya dipakai aplikasi FullyFilled sendiri, tetapi bisa juga
dipakai kelompok lain yang ingin pengguna mereka punya akun FullyFilled.

**Alurnya:**

```
1. POST /auth/register atau /auth/login   → dapat { token, expiresIn, user }
2. Simpan token (berlaku 7 hari = 604800 detik)
3. Kirim di setiap request berikutnya:
     X-API-Key: <API_KEY_KELOMPOKMU>
     Authorization: Bearer <token>
4. Kalau dapat 401 UNAUTHORIZED → token kedaluwarsa, login ulang
```

Setiap pengguna hanya bisa membaca dan mengubah datanya sendiri. Data milik orang lain dijawab
`403 FORBIDDEN`.

> **Akun uji:** `demo@fullyfilled.app` / `Demo1234` (data uji saja, jangan simpan data asli).

### 6.1 `POST /auth/register`: daftar akun

| Field | Tipe | Wajib | Batas |
|---|---|---|---|
| `name` | string | ✅ | 2–50 karakter |
| `email` | string | ✅ | format email, maks 100 karakter |
| `password` | string | ✅ | 8–72 karakter |
| `weightKg` | number | ⚪ | 20..300, langsung disimpan ke profil |

```json
{ "name": "Nyam Tester", "email": "tester@contoh.test", "password": "Rahasia123", "weightKg": 68 }
```

**Response `201`**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 604800,
  "user": { "id": "u3n8d2k5p0abcde", "name": "Nyam Tester", "email": "tester@contoh.test" }
}
```

Error: `400 VALIDATION_ERROR`, `409 EMAIL_TAKEN`.

### 6.2 `POST /auth/login`: masuk

```json
{ "email": "demo@fullyfilled.app", "password": "Demo1234" }
```

Response `200` sama bentuknya dengan register. Email atau sandi salah dijawab
`401 INVALID_CREDENTIALS` (pesannya sengaja sama untuk keduanya).

### 6.3 `GET /me`: akun dan profil sendiri

**Response `200`**

```json
{
  "user": { "id": "u3n8d2k5p0abcde", "name": "Nyam Tester", "email": "tester@contoh.test" },
  "profile": {
    "currentKg": 68,
    "goalKg": 62,
    "heightCm": 160,
    "ageYears": 21,
    "sex": "female",
    "dailyWalkTargetM": 3000
  }
}
```

Field profil yang belum diisi bernilai `null`.

### 6.4 `PUT /me/profile`: ganti profil

**Mengganti seluruh profil.** Field yang tidak dikirim atau dikirim `null` akan **dikosongkan**, jadi
kirim semua field yang ingin dipertahankan.

| Field | Tipe | Batas |
|---|---|---|
| `currentKg` | number \| null | 20..300 |
| `goalKg` | number \| null | 20..300 |
| `heightCm` | number \| null | 100..250 (ketiganya atau tidak sama sekali) |
| `ageYears` | number \| null | 13..100 (dibulatkan) |
| `sex` | `"male"` \| `"female"` \| null | |
| `dailyWalkTargetM` | number \| null | 500..20000 meter |

```json
{ "currentKg": 67.5, "goalKg": 62, "heightCm": 160, "ageYears": 21, "sex": "female", "dailyWalkTargetM": 3000 }
```

Response `200`: objek profil setelah disimpan.

### 6.5 `POST /walk-plans`: simpan rencana jalan

Jarak, durasi, dan kalori **dihitung ulang di server** memakai berat dan data tubuh dari profil
pengguna (bukan dari client). Karena itu profil wajib sudah punya `currentKg`.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `origin` | `{ lat, lng }` | ✅ | |
| `destination` | `{ lat, lng }` | ✅ | |
| `destinationName` | string | ⚪ | Nama tempat, maks 100 karakter |
| `activity` | `"walk"` \| `"jog"` \| `"run"` | ⚪ | Bawaan `"walk"` |

```json
{
  "origin":      { "lat": -6.8915, "lng": 107.6098 },
  "destination": { "lat": -6.9025, "lng": 107.6186 },
  "destinationName": "Taman Lansia",
  "activity": "walk"
}
```

**Response `201`**

```json
{
  "id": "wp7k2m9x4q1abcd",
  "userId": "u3n8d2k5p0abcde",
  "destinationName": "Taman Lansia",
  "origin": { "lat": -6.8915, "lng": 107.6098 },
  "destination": { "lat": -6.9025, "lng": 107.6186 },
  "distanceM": 2258,
  "activity": "walk",
  "durationMin": 28,
  "caloriesKcal": 111,
  "status": "planned",
  "createdAt": "2026-11-23T08:00:00.000Z",
  "completedAt": null
}
```

Error: `400`, `401`, `422 PROFILE_INCOMPLETE` (berat belum diisi), `422 ROUTE_NOT_FOUND`,
`503 ROUTING_UNAVAILABLE`.

### 6.6 `GET /walk-plans`: riwayat rencana jalan

Query opsional:

| Parameter | Nilai | Bawaan |
|---|---|---|
| `status` | `planned` atau `completed` | semua |
| `limit` | 1..50 | 20 |

Contoh: `GET /walk-plans?status=completed&limit=10`

**Response `200`:** `{ "items": [ <rencana jalan>, ... ] }`, terbaru lebih dulu.

### 6.7 `PATCH /walk-plans/{id}/complete`: tandai selesai

Tanpa body. Hanya pemilik rencana yang boleh, dan hanya sekali.

**Response `200`**

```json
{
  "walkPlan": { "id": "wp7k2m9x4q1abcd", "status": "completed", "completedAt": "2026-11-23T09:00:00.000Z", "...": "..." },
  "progress": {
    "date": "2026-11-23",
    "walkedM": 2258,
    "burnedKcal": 111,
    "completedWalks": 1,
    "dailyTargetM": 3000,
    "remainingM": 742
  }
}
```

Error: `401`, `403 FORBIDDEN` (milik orang lain), `404 WALK_PLAN_NOT_FOUND`,
`409 WALK_PLAN_ALREADY_COMPLETED`.

### 6.8 `GET /progress/today`: progres hari ini

Menghitung semua rencana jalan yang diselesaikan hari ini menurut zona waktu **Asia/Jakarta (WIB)**.
Bila pengguna belum mengatur `dailyWalkTargetM`, target bawaan 3000 m.

```json
{ "date": "2026-11-23", "walkedM": 2258, "burnedKcal": 111, "completedWalks": 1, "dailyTargetM": 3000, "remainingM": 742 }
```

`remainingM` tidak pernah negatif.

---

## 7. Format error dan daftar kode

Semua error (dari gateway maupun service) memakai bentuk yang sama:

```json
{ "error": { "code": "ROUTE_NOT_FOUND", "message": "Rute jalan kaki ke tujuan ini tidak tersedia." } }
```

Error validasi menambahkan `details` per field:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Data yang dikirim tidak valid.",
    "details": [
      { "field": "weightKg", "message": "Harus angka antara 20 dan 300." },
      { "field": "origin.lat", "message": "Harus angka antara -90 dan 90." }
    ]
  }
}
```

**Selalu periksa `error.code`, bukan `message`.** Pesan bisa berubah, kode tidak.

| Status | `code` | Arti | Yang sebaiknya kamu lakukan |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | Body atau query tidak valid | Perbaiki field di `details` |
| 400 | `INVALID_JSON` | Body bukan JSON yang valid | Cek `Content-Type` dan format JSON |
| 401 | `UNAUTHORIZED` | API key tidak ada/salah, atau token tidak ada/kedaluwarsa | Cek header; login ulang bila token |
| 401 | `INVALID_CREDENTIALS` | Email atau sandi salah | Minta pengguna mengisi ulang |
| 403 | `FORBIDDEN` | Data milik pengguna lain | Jangan diulang |
| 404 | `NOT_FOUND` | Endpoint tidak ada | Cek path (harus diawali `/api/`) |
| 404 | `WALK_PLAN_NOT_FOUND` | Rencana jalan tidak ada | |
| 409 | `EMAIL_TAKEN` | Email sudah terdaftar | Arahkan ke login |
| 409 | `WALK_PLAN_ALREADY_COMPLETED` | Rencana sudah selesai | Abaikan atau refresh data |
| 422 | `ROUTE_NOT_FOUND` | Tidak ada jalur jalan kaki, atau jarak di luar 200 m – 15 km | Pilih tujuan lain |
| 422 | `PROFILE_INCOMPLETE` | Berat badan belum diisi di profil | Isi lewat `PUT /me/profile` |
| 429 | `TOO_MANY_REQUESTS` | Melebihi batas pemanggilan | Tunggu ±1 detik, ulangi |
| 503 | `ROUTING_UNAVAILABLE` | Mesin rute (OSRM) tidak bisa dihubungi | Coba lagi nanti |
| 503 | `ELEVATION_UNAVAILABLE` | Layanan elevasi tidak bisa dihubungi | Coba lagi nanti, `/estimate` tetap bisa |
| 503 | `NUTRITION_UNAVAILABLE` | API gizi kelompok Dani tidak tersedia | Coba lagi nanti |
| 503 | `TRAILS_UNAVAILABLE` | API trek kelompok Salma tidak tersedia | Coba lagi nanti |
| 503 | `DATABASE_UNAVAILABLE` | Database terganggu | Coba lagi nanti |
| 503 | `AUTH_UNAVAILABLE` | Fitur akun belum dikonfigurasi di server | Kabari kami |
| 500 | `INTERNAL_ERROR` | Kesalahan di server | Kabari kami beserta waktu kejadian |

---

## 8. Contoh kode lengkap

Semua contoh di bawah memanggil `POST /walk-plans/estimate`. Simpan API key di variabel lingkungan
`FULLYFILLED_API_KEY`, jangan ditulis langsung di kode.

### cURL (Linux / macOS / Git Bash)

```bash
curl -X POST https://inggrisbng2.stei.site/api/walk-plans/estimate \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $FULLYFILLED_API_KEY" \
  -d '{"origin":{"lat":-6.8915,"lng":107.6098},"destination":{"lat":-6.9025,"lng":107.6186},"weightKg":68}'
```

### PowerShell (Windows)

```powershell
$body = @{
  origin      = @{ lat = -6.8915; lng = 107.6098 }
  destination = @{ lat = -6.9025; lng = 107.6186 }
  weightKg    = 68
} | ConvertTo-Json

Invoke-RestMethod -Method Post `
  -Uri "https://inggrisbng2.stei.site/api/walk-plans/estimate" `
  -Headers @{ "X-API-Key" = $env:FULLYFILLED_API_KEY } `
  -ContentType "application/json" `
  -Body $body
```

### JavaScript / TypeScript (Node 18+, browser, React Native, Expo)

```ts
const BASE_URL = "https://inggrisbng2.stei.site/api";
const API_KEY = process.env.FULLYFILLED_API_KEY!;

type LatLng = { lat: number; lng: number };

export async function estimateWalk(origin: LatLng, destination: LatLng, weightKg: number) {
  const res = await fetch(`${BASE_URL}/walk-plans/estimate`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-API-Key": API_KEY },
    body: JSON.stringify({ origin, destination, weightKg }),
    signal: AbortSignal.timeout(15_000),
  });

  // Saat server mati, Cloudflare bisa menjawab HTML/teks, bukan JSON.
  const text = await res.text();
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`FullyFilled tidak tersedia (HTTP ${res.status})`);
  }

  if (!res.ok) {
    // data.error.code: kode tetap, data.error.message: pesan untuk pengguna
    throw Object.assign(new Error(data.error?.message ?? "Gagal"), { code: data.error?.code, status: res.status });
  }
  return data; // { distanceM, activities, route, ... }
}

// Pemakaian
const result = await estimateWalk({ lat: -6.8915, lng: 107.6098 }, { lat: -6.9025, lng: 107.6186 }, 68);
const walk = result.activities.find((a: any) => a.activity === "walk");
console.log(`${(result.distanceM / 1000).toFixed(1)} km, ${walk.durationMin} menit, ${walk.caloriesKcal} kkal`);
```

### Express (backend kelompokmu sebagai perantara)

Cara yang disarankan: aplikasimu memanggil backend-mu, backend-mu memanggil FullyFilled. API key tetap
di server.

```ts
import express from "express";

const app = express();
app.use(express.json());

app.post("/api/walk-estimate", async (req, res) => {
  const upstream = await fetch("https://inggrisbng2.stei.site/api/walk-plans/estimate", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-API-Key": process.env.FULLYFILLED_API_KEY! },
    body: JSON.stringify(req.body),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);

  if (!upstream) return res.status(503).json({ error: "Layanan FullyFilled tidak tersedia" });
  const isJson = upstream.headers.get("content-type")?.includes("application/json");
  if (!isJson) return res.status(503).json({ error: "Layanan FullyFilled tidak tersedia" });
  res.status(upstream.status).json(await upstream.json());
});
```

### Python (`requests`)

```python
import os
import requests

BASE_URL = "https://inggrisbng2.stei.site/api"
API_KEY = os.environ["FULLYFILLED_API_KEY"]

def estimate_walk(origin, destination, weight_kg, body=None):
    payload = {"origin": origin, "destination": destination, "weightKg": weight_kg}
    if body:  # {"heightCm": 160, "ageYears": 21, "sex": "female"}, ketiganya
        payload.update(body)

    r = requests.post(
        f"{BASE_URL}/walk-plans/estimate",
        json=payload,
        headers={"X-API-Key": API_KEY},
        timeout=15,
    )
    if "application/json" not in r.headers.get("content-type", ""):
        raise RuntimeError(f"FullyFilled tidak tersedia (HTTP {r.status_code})")

    data = r.json()
    if not r.ok:
        err = data["error"]
        raise RuntimeError(f"{err['code']}: {err['message']}")
    return data

result = estimate_walk({"lat": -6.8915, "lng": 107.6098}, {"lat": -6.9025, "lng": 107.6186}, 68)
for a in result["activities"]:
    print(f"{a['label']}: {a['durationMin']} menit, {a['caloriesKcal']} kkal")
```

### Login lalu memanggil endpoint pengguna (JavaScript)

```ts
const headers = { "Content-Type": "application/json", "X-API-Key": API_KEY };

const login = await fetch(`${BASE_URL}/auth/login`, {
  method: "POST",
  headers,
  body: JSON.stringify({ email: "demo@fullyfilled.app", password: "Demo1234" }),
}).then((r) => r.json());

const authed = { ...headers, Authorization: `Bearer ${login.token}` };

const progress = await fetch(`${BASE_URL}/progress/today`, { headers: authed }).then((r) => r.json());
console.log(`Hari ini: ${progress.walkedM} m dari ${progress.dailyTargetM} m`);
```

---

## 9. Resep integrasi

### Menggambar rute di peta (Leaflet)

`route.geometry` sudah GeoJSON, jadi bisa langsung dipakai:

```js
const result = await estimateWalk(origin, destination, 68);
L.geoJSON(result.route.geometry, { style: { color: "#2e7d32", weight: 5 } }).addTo(map);
```

Kalau library petamu butuh `[lat, lng]` (misalnya `L.polyline`), balik urutannya:

```js
const latLngs = result.route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
L.polyline(latLngs).addTo(map);
```

### Menampilkan estimasi untuk banyak tempat

Misalnya daftar 10 taman terdekat. Ingat batas **10 request/detik**: jangan kirim semuanya sekaligus.
Kirim berurutan atau maksimal beberapa paralel, dan simpan hasilnya (cache).

```ts
const results = [];
for (const place of places) {
  results.push(await estimateWalk(userLocation, place.location, weightKg).catch(() => null));
}
```

### Hanya menampilkan trek yang landai

```ts
const t = await fetch(`${BASE_URL}/walk-plans/terrain`, {
  method: "POST",
  headers: { "Content-Type": "application/json", "X-API-Key": API_KEY },
  body: JSON.stringify({ origin, destination }),
}).then((r) => r.json());

if (t.terrain?.recommended) showBadge(`Trek ${t.terrain.label}`);
```

### Menyarankan aktivitas untuk membakar kalori makanan

```ts
const kcalMakanan = 250;
const est = await estimateWalk(origin, destination, weightKg);
const cukup = est.activities.filter((a) => a.caloriesKcal >= kcalMakanan);
// Kalau kosong: rute ini belum cukup, sarankan tujuan yang lebih jauh.
```

---

## 10. Praktik yang disarankan

- **Panggil dari backend**, bukan dari aplikasi pengguna, supaya API key tidak bocor.
- **Cache hasil** untuk pasangan titik yang sama. Rute A ke B jarang berubah, jadi menyimpan hasil
  beberapa menit sampai beberapa jam menghemat kuota dan mempercepat aplikasimu.
- **Bulatkan koordinat** ke 4–5 angka desimal (±1–10 m) supaya cache lebih sering kena.
- **Pasang timeout** (misalnya 15 detik) dan tampilkan pesan ramah saat layanan tidak tersedia.
- **Tangani respons non-JSON.** Saat STB mati, Cloudflare menjawab HTML/teks. Cek `Content-Type` dulu
  sebelum `JSON.parse`.
- **Retry hanya untuk `429` dan `503`**, dengan jeda (misalnya 1 s, 2 s, 4 s). Jangan retry `4xx`
  lainnya karena hasilnya akan sama.
- **Baca `error.code`, tampilkan `error.message`.**
- **Jangan kirim data tubuh** (tinggi, umur, jenis kelamin) tanpa persetujuan penggunamu. Tanpa data itu
  API tetap jalan dengan template standar.
- **Cantumkan atribusi** data rute dan elevasi di aplikasimu (lihat [bagian 13](#13-atribusi-data)).

---

## 11. Troubleshooting

| Gejala | Kemungkinan penyebab | Solusi |
|---|---|---|
| `401 UNAUTHORIZED` "API key tidak valid." | Header `X-API-Key` tidak dikirim, salah ketik, atau ada spasi | Cek nama header dan nilainya |
| `401 UNAUTHORIZED` "Silakan masuk terlebih dahulu." | Token JWT tidak ada, salah format, atau kedaluwarsa (7 hari) | Pastikan formatnya `Bearer <token>`, login ulang |
| `400 INVALID_JSON` | Body bukan JSON, atau `Content-Type` tidak dikirim | Tambahkan `Content-Type: application/json` |
| `400 VALIDATION_ERROR` di `heightCm`/`ageYears`/`sex` | Hanya sebagian data tubuh yang dikirim | Kirim ketiganya atau hapus ketiganya |
| `400 VALIDATION_ERROR` di `origin.lat` | Koordinat dikirim sebagai string (`"-6.89"`) atau tertukar | Kirim sebagai number, `lat` dulu |
| `422 ROUTE_NOT_FOUND` | Jarak < 200 m atau > 15 km, atau titik di laut/tanpa jalan | Pilih titik lain |
| `404 NOT_FOUND` "Gunakan path /api/." | Lupa awalan `/api` | `https://inggrisbng2.stei.site/api/...` |
| `429 TOO_MANY_REQUESTS` | Terlalu banyak request bersamaan | Kurangi paralel, tambah cache |
| `error code: 1033`, `502`, `530`, atau halaman HTML Cloudflare | STB atau Cloudflare Tunnel sedang mati | Bukan salahmu. Coba lagi nanti dan kabari kami |
| Error CORS di browser | Header kustom selain yang diizinkan | Hanya `Content-Type`, `X-API-Key`, `Authorization` yang diizinkan |
| Garis rute muncul di tempat yang salah (misalnya di laut) | Urutan `[lng, lat]` GeoJSON diperlakukan sebagai `[lat, lng]` | Balik urutannya (lihat [bagian 9](#9-resep-integrasi)) |

Kalau masih bermasalah, kabari kami dengan: **waktu kejadian**, **endpoint**, **body request** (tanpa
API key), dan **response** yang kamu terima.

---

## 12. Cara perhitungan

Supaya kamu bisa menjelaskan angkanya ke penggunamu.

**Rute dan jarak** dari OSRM (profil jalan kaki, data OpenStreetMap), mengikuti jalan sebenarnya.

**Durasi dan pace** dari kecepatan rata-rata tiap aktivitas (Compendium of Physical Activities,
Ainsworth dkk., 2011):

| Aktivitas | Kecepatan | Pace | MET |
|---|---|---|---|
| `walk` Jalan santai | 4,8 km/jam | 12,5 menit/km | 3,5 |
| `jog` Lari pelan | 8,0 km/jam | 7,5 menit/km | 8,3 |
| `run` Lari sedang | 9,7 km/jam | 6,2 menit/km | 9,8 |

```
durasi (jam) = jarak (km) ÷ kecepatan
pace         = 60 ÷ kecepatan            (menit/km)
```

**Kalori** memakai *corrected MET* (MET dikali metabolisme istirahat orang itu):

```
BMR pria   = 10 × berat + 6,25 × tinggi − 5 × umur + 5      (Mifflin-St Jeor, kkal/hari)
BMR wanita = 10 × berat + 6,25 × tinggi − 5 × umur − 161
kalori     = MET × (BMR ÷ 24) × durasi (jam)
```

Tanpa data tubuh, dipakai template pria 170 cm 25 tahun dengan berat asli (`calorieMethod: "standard"`).

**Penilaian trek:** ketinggian maksimal 100 titik di sepanjang rute (tersebar merata) diambil dari
Open-Meteo, lalu:

```
naik-turun per km = (total naik + total turun) ÷ jarak (km)
```

Angka ini lalu dibandingkan dengan ambang di [bagian 5.4](#54-post-walk-plansterrain-rekomendasi-trek).

Semua angka adalah **estimasi**, bukan saran medis.

---

## 13. Atribusi data

Kalau aplikasimu menampilkan data dari API ini, mohon cantumkan:

- Rute: **© OpenStreetMap contributors** (ODbL), lewat [OSRM](https://project-osrm.org).
- Elevasi: **[Open-Meteo.com](https://open-meteo.com)** (CC BY 4.0), untuk fitur trek.
- Perhitungan: **FullyFilled API (kelompok inggrisbng2)**.

Contoh teks singkat di aplikasi:

> Rute © OpenStreetMap contributors · Elevasi Open-Meteo.com · Estimasi oleh FullyFilled

---

Dokumen lain: [`README.md`](README.md) (arsitektur dan cara menjalankan server) dan
[`openapi.yaml`](openapi.yaml) (kontrak OpenAPI).
