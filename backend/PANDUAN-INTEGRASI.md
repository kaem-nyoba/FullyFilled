# Panduan Integrasi API FullyFilled (inggrisbng2)

Panduan ini untuk **kelompok lain** yang ingin memakai API FullyFilled. Isinya cara mendapat akses,
aturan umum, alur login, kode error, contoh kode, dan troubleshooting. **Daftar endpoint beserta input
dan output ada di [`/api/docs`](https://inggrisbng2.stei.site/api/docs)**, yang dibuat langsung oleh
server, jadi selalu sesuai kode yang berjalan.

| | |
|---|---|
| **Base URL** | `https://inggrisbng2.stei.site/api` |
| **Dokumentasi endpoint** | `GET https://inggrisbng2.stei.site/api/docs` |
| **Cek hidup** | `GET https://inggrisbng2.stei.site/api/health` |
| **Format** | JSON (`Content-Type: application/json`) |
| **Autentikasi** | Header `X-API-Key` (wajib), ditambah `Authorization: Bearer <JWT>` untuk data pengguna |
| **Batas pemanggilan** | 10 request/detik per IP, toleransi lonjakan 20 |
| **Kontak** | Kelompok inggrisbng2 (FullyFilled), lewat API Registry kelas |

---

## 1. Yang bisa kamu pakai

| Fitur | Endpoint | Kegunaan di aplikasimu |
|---|---|---|
| **Estimasi rute, durasi, pace, kalori** | `POST /walk-plans/estimate` | Dari titik A ke B: jarak jalan kaki, garis rute (GeoJSON) untuk peta, serta menit dan kalori untuk jalan santai, lari pelan, dan lari sedang |
| **Rekomendasi trek** | `POST /walk-plans/terrain` | Apakah rute A ke B landai, sedang, atau berbukit (dari data elevasi) |
| **Akun dan progres** | `/auth/*`, `/me`, `/walk-plans`, `/progress/today` | Menyimpan rencana jalan per pengguna dan melihat progres harian |

Contoh pemakaian: aplikasi peta bisa menampilkan "±28 menit jalan, ±111 kkal" di samping setiap taman;
aplikasi gizi bisa menyarankan "bakar kalori makan siangmu dengan jalan ke tempat X".

---

## 2. Mulai cepat

**1. Pastikan server hidup** (tanpa kunci):

```bash
curl -i https://inggrisbng2.stei.site/api/health
```

**2. Minta API key** ke kelompok inggrisbng2 (lihat [bagian 3](#3-mendapatkan-api-key)).

**3. Panggil endpoint utama:**

```bash
curl -X POST https://inggrisbng2.stei.site/api/walk-plans/estimate \
  -H "Content-Type: application/json" \
  -H "X-API-Key: <API_KEY_KELOMPOKMU>" \
  -d '{"origin":{"lat":-6.8915,"lng":107.6098},"destination":{"lat":-6.9025,"lng":107.6186},"weightKg":68}'
```

Kalau response berisi `distanceM` dan `activities`, integrasimu sudah jalan.

> **Pengguna Windows PowerShell:** `curl` di PowerShell adalah alias `Invoke-WebRequest`. Pakai
> `curl.exe` atau `Invoke-RestMethod`.

---

## 3. Mendapatkan API key

1. Hubungi kelompok **inggrisbng2** lewat kontak di API Registry kelas. Sebutkan nama kelompokmu dan
   fitur yang akan dipakai.
2. Kamu mendapat **satu kunci khusus untuk kelompokmu**, yang bisa dicabut sendiri tanpa mengganggu
   kelompok lain.
3. Kirim kunci di header **`X-API-Key`** pada setiap request, kecuali `GET /api`, `/api/health`, dan
   `/api/docs`.

**Jaga kunci tetap rahasia:** jangan commit kunci ke repositori (pakai `.env`), dan sebaiknya panggil
API ini **dari backend-mu**, bukan langsung dari aplikasi/browser. Kalau kunci bocor, kabari kami.

---

## 4. Aturan umum

- **Nama field** bahasa Inggris `camelCase`, dengan satuan di akhir nama: `distanceM` (meter),
  `durationMin` (menit), `weightKg`, `heightCm`, `caloriesKcal`, `speedKmh`, `paceMinPerKm`.
- **Koordinat** selalu `{ "lat": ..., "lng": ... }`. Satu-satunya pengecualian: `route.geometry`
  memakai **GeoJSON**, yang urutannya `[lng, lat]`.
- **Waktu** memakai ISO 8601 UTC, misalnya `2026-11-23T08:00:00.000Z`.
- **Batas:** 10 request/detik per IP (lonjakan sampai 20), body maksimal 100 KB, satu request ditunggu
  maksimal 15 detik. Kelebihan dijawab `429 TOO_MANY_REQUESTS`.
- **CORS** terbuka (`Access-Control-Allow-Origin: *`) untuk header `Content-Type`, `X-API-Key`, dan
  `Authorization`. Tetapi memanggil dari browser berarti API key terlihat pengguna.
- **Ketersediaan:** server berjalan di STB kelompok kami lewat Cloudflare Tunnel. Kalau STB atau tunnel
  mati, Cloudflare menjawab halaman error (`1033`, `502`, `530`) yang **bukan JSON**.

---

## 5. Alur akun pengguna (API key + JWT)

Endpoint akun menyimpan data per pengguna. Biasanya dipakai aplikasi FullyFilled sendiri, tetapi bisa
juga dipakai kelompok lain.

```
1. POST /auth/register atau /auth/login   → dapat { token, expiresIn, user }
2. Simpan token (berlaku 7 hari = 604800 detik)
3. Kirim di setiap request berikutnya:
     X-API-Key: <API_KEY_KELOMPOKMU>
     Authorization: Bearer <token>
4. Kalau dapat 401 UNAUTHORIZED → token kedaluwarsa, login ulang
```

Setiap pengguna hanya bisa membaca dan mengubah datanya sendiri. Data milik orang lain dijawab
`403 FORBIDDEN`. Sebelum menyimpan rencana jalan, berat badan harus diisi lewat `PUT /me/profile`.

> **Akun uji:** `demo@fullyfilled.app` / `Demo1234` (data uji saja, jangan simpan data asli).

---

## 6. Kode error

Semua error (dari gateway maupun service) memakai bentuk yang sama. Error validasi menambahkan
`details` per field:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Data yang dikirim tidak valid.",
    "details": [{ "field": "weightKg", "message": "Harus angka antara 20 dan 300." }]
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
| 503 | `TRAILS_UNAVAILABLE` | API wisata jalan kaki kelompok Salma (NusaJalur) tidak tersedia | Coba lagi nanti |
| 503 | `DATABASE_UNAVAILABLE` | Database terganggu | Coba lagi nanti |
| 503 | `AUTH_UNAVAILABLE` | Fitur akun belum dikonfigurasi di server | Kabari kami |
| 500 | `INTERNAL_ERROR` | Kesalahan di server | Kabari kami beserta waktu kejadian |

---

## 7. Contoh kode (JavaScript / TypeScript)

Bisa dipakai di Node 18+, browser, React Native, atau Expo. Simpan API key di variabel lingkungan,
jangan ditulis langsung di kode.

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

**Login lalu memanggil endpoint pengguna:**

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

**Menggambar rute di peta:** `route.geometry` sudah GeoJSON, jadi bisa langsung dipakai, misalnya
`L.geoJSON(result.route.geometry).addTo(map)` di Leaflet. Kalau library petamu butuh `[lat, lng]`,
balik urutannya: `coordinates.map(([lng, lat]) => [lat, lng])`.

---

## 8. Praktik yang disarankan dan troubleshooting

- **Panggil dari backend**, **cache hasil** untuk pasangan titik yang sama, dan **pasang timeout**
  (misalnya 15 detik).
- **Retry hanya untuk `429` dan `503`**, dengan jeda (1 s, 2 s, 4 s). `4xx` lainnya akan tetap sama.
- **Jangan kirim data tubuh** (tinggi, umur, jenis kelamin) tanpa persetujuan penggunamu. Tanpa data itu
  API tetap jalan dengan template standar.

| Gejala | Kemungkinan penyebab | Solusi |
|---|---|---|
| `401` "API key tidak valid." | Header `X-API-Key` tidak dikirim, salah ketik, atau ada spasi | Cek nama header dan nilainya |
| `401` "Silakan masuk terlebih dahulu." | Token tidak ada, salah format, atau kedaluwarsa (7 hari) | Formatnya `Bearer <token>`; login ulang |
| `400 INVALID_JSON` | Body bukan JSON, atau `Content-Type` tidak dikirim | Tambahkan `Content-Type: application/json` |
| `400 VALIDATION_ERROR` di `heightCm`/`ageYears`/`sex` | Hanya sebagian data tubuh yang dikirim | Kirim ketiganya atau hapus ketiganya |
| `400 VALIDATION_ERROR` di `origin.lat` | Koordinat dikirim sebagai string atau tertukar | Kirim sebagai number, `lat` dulu |
| `422 ROUTE_NOT_FOUND` | Jarak < 200 m atau > 15 km, atau titik tanpa jalan | Pilih titik lain |
| `404` "Gunakan path /api/." | Lupa awalan `/api` | `https://inggrisbng2.stei.site/api/...` |
| `error code: 1033`, `502`, `530`, atau halaman HTML | STB atau Cloudflare Tunnel sedang mati | Bukan salahmu. Coba lagi nanti dan kabari kami |
| Garis rute muncul di laut | Urutan GeoJSON `[lng, lat]` dibaca sebagai `[lat, lng]` | Balik urutannya |

Kalau masih bermasalah, kabari kami dengan: **waktu kejadian**, **endpoint**, **body request** (tanpa
API key), dan **response** yang kamu terima.

---

## 9. Atribusi data

Kalau aplikasimu menampilkan data dari API ini, mohon cantumkan:

> Rute © OpenStreetMap contributors · Elevasi Open-Meteo.com · Estimasi oleh FullyFilled

Cara perhitungan durasi, kalori, dan penilaian trek dijelaskan di [`README.md`](README.md#aturan-perhitungan).
Semua angka adalah **estimasi**, bukan saran medis.
