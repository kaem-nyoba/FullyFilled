# FullyFilled Core Service (inggrisbng2)

Microservice inti aplikasi **FullyFilled** untuk Tugas Besar II3160 TST × II3140 PWAM.
Tema: **Health & Wellbeing**, membantu pengguna mencapai target berat badan lewat rencana jalan kaki
sehat. Service ini menghitung **rute jalan kaki**, **durasi, pace, dan kalori** untuk jalan santai,
lari pelan, dan lari sedang, **rekomendasi trek** dari data elevasi, dan (berikutnya) **progres target
harian**.

| | |
|---|---|
| **Base URL** | `https://inggrisbng2.stei.site/api` |
| **Health check** | `https://inggrisbng2.stei.site/api/health` |
| **Kontrak API** | [`openapi.yaml`](openapi.yaml) (OpenAPI 3.0.3) |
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
 │                                └──▶ Open-Meteo (elevasi)                                     │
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
  domain/
    walk.ts          LatLng, RouteProvider, batas jarak 0,2–15 km
    activity.ts      profil aktivitas (kecepatan, MET), BMR, estimateActivity
    terrain.ts       ElevationProvider, pickPoints, assessTerrain (ambang landai/berbukit)
    errors.ts        DomainError
  application/       use case: estimateWalk, assessRouteTerrain
  infrastructure/    adapter ke luar (Anti-Corruption Layer):
                     OsrmRouteProvider (OSRM), OpenMeteoElevationProvider (Open-Meteo)
  interfaces/http/   Express: routing, validasi request, API key, format error
```

Lapisan `domain/` tidak bergantung pada Express, PocketBase, OSRM, atau Open-Meteo. Kedua layanan
luar dibungkus adapter yang menerjemahkan format mereka ke model kita: OSRM (`lng,lat`, `distance`)
menjadi `{ lat, lng }` dan `distanceM`, Open-Meteo (`latitude=a,b&longitude=x,y`) menjadi daftar
ketinggian. Penyedia rute atau elevasi bisa diganti tanpa mengubah domain.

Padanan istilah makalah DDD dengan kode:

| Makalah | Kode |
|---|---|
| Rencana Jalan | `WalkPlan` |
| Kalkulator Kalori | `estimateActivity`, `bmrKcalPerDay` |
| Jenis Aktivitas | `ActivityProfile` (`walk`, `jog`, `run`) |
| Penilaian Trek | `assessTerrain` |
| Penyedia Rute | `RouteProvider` / `OsrmRouteProvider` |
| Penyedia Elevasi | `ElevationProvider` / `OpenMeteoElevationProvider` |
| Koordinat | `LatLng` |
| Jalan Selesai (event) | `WalkCompleted` (direncanakan) |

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

## 3. Daftar endpoint

Kontrak lengkap (format request, response, dan error) ada di [`openapi.yaml`](openapi.yaml).
Buka di [editor.swagger.io](https://editor.swagger.io) untuk tampilan interaktif.

| Method | Endpoint | Auth | Fungsi | Status |
|---|---|---|---|---|
| GET | `/health` | – | Cek service dan database | ✅ Tersedia |
| GET | `/` | – | Daftar endpoint | ✅ Tersedia |
| POST | `/walk-plans/estimate` | `X-API-Key` | Rute, jarak, dan durasi, pace, kalori untuk jalan santai, lari pelan, lari sedang (tanpa menyimpan) | ✅ Tersedia |
| POST | `/walk-plans/terrain` | `X-API-Key` | Rekomendasi trek: landai, sedang, atau berbukit, dari data elevasi | ✅ Tersedia |
| GET | `/nutrition?q=tempeh` | `X-API-Key` | Gizi makanan per 100 g (USDA, lewat API Intakely kelompok Dani) | ✅ Tersedia |
| GET | `/trails?city=&lat=&lng=` | `X-API-Key` | Trek wisata jalan kaki terkurasi (lewat API kelompok Salma) | ✅ Tersedia |
| POST | `/auth/register` | `X-API-Key` | Daftar akun, dapat JWT | ✅ Tersedia |
| POST | `/auth/login` | `X-API-Key` | Masuk, dapat JWT | ✅ Tersedia |
| GET | `/me` | `X-API-Key` + JWT | Akun dan profil sendiri | ✅ Tersedia |
| PUT | `/me/profile` | `X-API-Key` + JWT | Ubah profil: berat, target, data tubuh, target jalan harian | ✅ Tersedia |
| POST / GET | `/walk-plans` | `X-API-Key` + JWT | Simpan rencana jalan (dihitung ulang di server) dan lihat riwayat | ✅ Tersedia |
| PATCH | `/walk-plans/{id}/complete` | `X-API-Key` + JWT | Tandai selesai, perbarui progres (hanya pemilik) | ✅ Tersedia |
| GET | `/progress/today` | `X-API-Key` + JWT | Progres jalan hari ini (Asia/Jakarta) | ✅ Tersedia |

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
4. Endpoint `/health` terbuka tanpa kunci.
5. **Kunci uji untuk penilai dan kelompok lain** tidak ditulis di README (repositori ini publik).
   Kunci uji diberikan lewat pengumpulan Edunex dan API Registry kelas. Akun uji pengguna:
   `demo@fullyfilled.app` / `Demo1234` (data uji saja).

Format error selalu sama, baik dari gateway maupun dari core-service:

```json
{ "error": { "code": "ROUTE_NOT_FOUND", "message": "Rute jalan kaki ke tujuan ini tidak tersedia." } }
```

| Status | `code` | Arti |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Body tidak valid (disertai `details` per field) |
| 400 | `INVALID_JSON` | Body bukan JSON |
| 401 | `UNAUTHORIZED` | API key tidak ada atau salah |
| 404 | `NOT_FOUND` | Endpoint tidak ada |
| 422 | `ROUTE_NOT_FOUND` | Tidak ada jalur jalan kaki, atau jarak di luar 0,2–15 km |
| 429 | `TOO_MANY_REQUESTS` | Melebihi batas pemanggilan |
| 503 | `ROUTING_UNAVAILABLE` | Mesin rute (OSRM) sedang tidak bisa dihubungi |
| 503 | `ELEVATION_UNAVAILABLE` | Layanan elevasi (Open-Meteo) sedang tidak bisa dihubungi. Hanya di `/walk-plans/terrain` |
| 500 | `INTERNAL_ERROR` | Kesalahan di server |

---

## 5. Contoh request

### Health check

```bash
curl -i https://inggrisbng2.stei.site/api/health
```

```json
{ "status": "ok", "service": "fullyfilled-core", "database": "ok", "time": "2026-11-23T08:00:00.000Z" }
```

### Estimasi rute, pace, dan kalori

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
    "geometry": { "type": "LineString", "coordinates": [[107.609759, -6.891502], "…", [107.618599, -6.902237]] }
  }
}
```

- `route.geometry` memakai format **GeoJSON** (urutan `[lng, lat]`), jadi bisa langsung digambar di
  peta. Semua field lain memakai `{ "lat", "lng" }`.
- `durationMin` dan `estimatedCaloriesKcal` di level atas sama dengan nilai `walk`, dipertahankan
  untuk klien versi lama.
- Kalori personal: tambahkan `"heightCm": 160, "ageYears": 21, "sex": "female"`. Hasilnya
  `calorieMethod: "personalized"` dengan kalori walk/jog/run 97/138/134.

### Rekomendasi trek

```bash
curl -X POST https://inggrisbng2.stei.site/api/walk-plans/terrain \
  -H "Content-Type: application/json" \
  -H "X-API-Key: <API_KEY_KELOMPOKMU>" \
  -d '{ "origin": { "lat": -6.9218, "lng": 107.6070 }, "destination": { "lat": -6.9175, "lng": 107.6095 } }'
```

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

Contoh lain di Bandung: rute contoh estimasi di atas bernilai 23,9 m/km (`moderate`), dan rute naik ke
arah Dago atas sekitar 85 m/km (`hilly`).

Contoh error validasi:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Data yang dikirim tidak valid.",
    "details": [{ "field": "weightKg", "message": "Harus angka antara 20 dan 300." }]
  }
}
```

---

## 6. Menjalankan sendiri

Prasyarat: Docker dan Docker Compose.

```bash
cd backend
cp .env.example .env        # lalu isi API_KEYS dengan kunci acak
docker compose up -d --build
curl -i http://localhost/api/health
```

Di STB, repo di-clone ke `/opt/FullyFilled`, lalu perintah yang sama dijalankan di `backend/`.
Update: `git pull` lalu `docker compose up -d --build`.

Catatan jaringan STB: STB mendapat internet lewat Windows Internet Connection Sharing. DNS-nya
(`192.168.137.1`) salah menjawab pertanyaan IPv6 untuk nama tanpa IPv6, sehingga Docker di STB diatur
memakai DNS itu (`/etc/docker/daemon.json`) dan unduhan PocketBase di Dockerfile memakai `wget -4`.

---

## 7. Integrasi dengan kelompok lain

| Arah | Kelompok | Data | Status |
|---|---|---|---|
| Kami memakai | Kelompok Salma | `GET /api/v1/trails` (Bearer token): trek wisata jalan kaki terkurasi, dipakai di tab Sekitar → Wisata | ✅ Terhubung |
| Kami memakai | Kelompok Dani | `GET /api/v1/ingredients` (partner key): info gizi bahan makanan | ✅ Terhubung |
| Kami menyediakan | Semua kelompok | `POST /walk-plans/estimate`: rute, pace, dan kalori jalan/lari | ✅ Tersedia |
| Kami menyediakan | Semua kelompok | `POST /walk-plans/terrain`: rekomendasi trek dari elevasi | ✅ Tersedia |

**API kelompok Salma** (`https://matchabaobei.stei.fun/api/v1`). Server kita masuk lewat
`POST /auth/login` dengan akun layanan (`SALMA_EMAIL`, `SALMA_PASSWORD` di `.env`), menyimpan
`access_token` di memori, dan masuk ulang sekali bila token ditolak (`401`). Adapter
`SalmaTrailProvider` menerjemahkan jawabannya ke model `Trail` (camelCase, meter, `lng`). Bila server
Salma mati atau akun belum diatur, `/trails` menjawab `503 TRAILS_UNAVAILABLE` dan fitur lain tetap jalan.
Setiap pemanggilan dicatat di log core-service dengan awalan `[salma]` (tanpa token dan sandi).

---

## 8. Atribusi data

- Rute jalan kaki: [OSRM](https://project-osrm.org) di `routing.openstreetmap.de`, data
  © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL).
- Elevasi: [Open-Meteo.com](https://open-meteo.com) Elevation API (Copernicus DEM GLO-90),
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Nilai MET: Ainsworth BE dkk. (2011), *Compendium of Physical Activities*, Medicine & Science in
  Sports & Exercise 43(8).
- Rumus BMR: Mifflin MD, St Jeor ST dkk. (1990), American Journal of Clinical Nutrition 51(2).
