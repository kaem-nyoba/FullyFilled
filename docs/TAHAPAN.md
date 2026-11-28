# Tahapan Pengembangan FullyFilled

Panduan langkah demi langkah dari awal sampai aplikasi siap dikumpulkan. Dikerjakan **berurutan dari
atas ke bawah**: tiap tahap memakai hasil tahap sebelumnya, jadi jangan lompat kecuali ditandai
"boleh paralel".

Dokumen ini pelengkap [PENGEMBANGAN.md](PENGEMBANGAN.md) (rancangan lengkap dan alasan keputusan).
Di sini fokusnya **urutan kerja dan progres**.

## Cara memakai

- Ganti status saat mulai atau selesai: ⏳ belum, 🔨 sedang, ✅ selesai.
- Setiap tahap punya:
  - **Tujuan**: kenapa tahap ini ada.
  - **Dikerjakan**: langkah-langkahnya.
  - **File**: file yang disentuh.
  - **Checkpoint**: cara membuktikan tahap ini berhasil. Jangan lanjut sebelum checkpoint lolos.
  - **Belajar**: konsep yang dipelajari di tahap ini.
- Kode tiap tahap ditulis sendiri (dipandu di chat), supaya sambil belajar.
- Setelah satu fase selesai: commit di `feat/backend`, merge ke `main`, `git push`.

## Ringkasan progres

| Fase | Isi | Status |
|---|---|---|
| 0 | Fondasi: makalah, infrastruktur, service pertama, app dasar | ✅ Selesai |
| 1 | Core subdomain: aktivitas, pace, kalori personal, rekomendasi trek (elevasi) | ✅ Selesai |
| 2 | App: menampilkan hasil core + titik awal GPS/manual | 🔨 Sedang |
| 3 | Akun dan data pengguna: login, simpan rencana, progres harian | ⏳ |
| 4 | Integrasi kelompok lain (Maps Salma, Gizi Dani) | ⏳ |
| 5 | Kualitas: testing dan perapian | ⏳ |
| 6 | Rilis: APK, dokumen akhir, video, pengumpulan | ⏳ |

Tenggat: **API Registry 29 Nov 2026**, **pengumpulan final 13 Des 2026, 23.59 WIB** (Edunex).

**Posisi sekarang → Tahap 2.1** (ApiService mengikuti kontrak baru).

---

# BAGIAN A: SUDAH SELESAI

## Fase 0: Fondasi ✅

### 0.1 Makalah DDD ✅
Deskripsi sistem, subdomain, bounded context. Sudah dikumpulkan (Tugas 1).

### 0.2 Infrastruktur backend ✅
- **Docker Compose** dengan 3 kontainer: `gateway` (Nginx), `core-service` (Express), `pocketbase`.
  Semuanya punya batas memori/CPU dan `restart: unless-stopped`.
- **Gateway Nginx:** satu-satunya pintu masuk, rate limit 10 request/detik per IP, error JSON seragam
  (404, 429), redirect `/api` → `/api/`.
- **PocketBase 0.40.6:** image sendiri untuk ARM64, data di volume `pb-data`, admin hanya di
  `127.0.0.1:8093`.
- **STB:** repo di `/opt/FullyFilled`. DNS Docker memakai `192.168.137.1` (masalah ICS). Nginx bawaan
  STB dimatikan supaya port 80 dipakai gateway.
- **Cloudflare Tunnel:** `https://inggrisbng2.stei.site/api` → `localhost:80` di STB.

Belajar: multi-stage build, `expose` vs `ports`, volume, reverse proxy, rate limit, DNS di kontainer.

### 0.3 Core service pertama ✅
- Lapisan DDD: `domain/`, `application/`, `infrastructure/`, `interfaces/http/`.
- `GET /api`: daftar endpoint.
- `GET /api/health`: cek service + database.
- `POST /api/walk-plans/estimate` (wajib `X-API-Key`): rute OSRM, jarak, durasi, kalori jalan santai.
- Format error seragam `{ error: { code, message, details? } }`.

Belajar: Express 5, middleware, router, error handler, dependency injection, ACL (OSRM `lng,lat`).

### 0.4 Aplikasi dasar ✅
- Layar: masuk (validasi form), target, beranda, ide makan, tempat di sekitar, rute (loading, siap,
  gagal). Navigasi stack + tab. State global + AsyncStorage. Maskot Nyam.
- `ApiService.ts`: `request()` bersama, timeout 10 detik, `ApiError`.
- Layar rute memakai angka asli dari `/walk-plans/estimate`.

### 0.5 Dokumen dan pengumpulan Milestone 2 ✅
`backend/README.md` + `README.pdf`, `backend/openapi.yaml`, README app, dokumentasi progres PWAM.

---

# BAGIAN B: BELUM SELESAI

## Fase 1: Core subdomain (rute, pace, kalori) ✅

Inti nilai API kita: dari titik awal dan tujuan, beri **rute + jarak** (dari OSRM), lalu **durasi,
pace, dan kalori** untuk beberapa jenis aktivitas, dihitung oleh **domain kita sendiri**.

Output yang saling berkaitan disatukan, topik yang berbeda dipisah. Jadi ada **2 endpoint**:

| Endpoint | Isi output | Tahap |
|---|---|---|
| `POST /walk-plans/estimate` | rute + jarak + 3 aktivitas (durasi, pace, kalori) | 1.1, 1.2 |
| `POST /walk-plans/terrain` (tambahan) | penilaian trek: landai/berbukit, direkomendasikan atau tidak | 1.3 |

`estimate` menjawab *"perjalanan ke sana seperti apa?"*. `terrain` menjawab *"treknya bagus atau
tidak?"*, memakai sumber data lain (Open-Meteo), dan kalau mati tidak mengganggu `estimate`.

### 1.1 Aktivitas dan pace ✅
**Tujuan:** `estimate` mengembalikan 3 pilihan aktivitas (jalan santai, lari pelan, lari sedang).
Durasi dihitung dari jarak dan kecepatan, bukan dari OSRM.

**Dikerjakan:**
1. `domain/activity.ts` (baru): tabel `ACTIVITY_PROFILES` dan fungsi `estimateActivity()`.

   | Aktivitas | Kecepatan | Pace | MET |
   |---|---|---|---|
   | `walk` Jalan santai | 4,8 km/jam | 12,5 menit/km | 3,5 |
   | `jog` Lari pelan | 8,0 km/jam | 7,5 menit/km | 8,3 |
   | `run` Lari sedang | 9,7 km/jam | 6,2 menit/km | 9,8 |

   Sumber: Compendium of Physical Activities (Ainsworth dkk., 2011).
2. `domain/walk.ts`: hapus `durationSec` dan rumus kalori lama.
3. `osrmRouteProvider.ts`: hanya kembalikan `distanceM` dan `geometry`.
4. `application/estimateWalk.ts`: tambahkan field `activities`. `durationMin` dan
   `estimatedCaloriesKcal` di level atas tetap ada (nilai jalan santai) supaya app tidak rusak.
5. `interfaces/http/app.ts`: hapus 2 baris router yang terdaftar dua kali.

**Checkpoint:** `npx tsc --noEmit` tanpa error. Setelah `docker compose up -d --build`,
`POST http://localhost/api/walk-plans/estimate` mengembalikan `activities` berisi 3 baris.

**Belajar:** logika bisnis di domain, interface sebagai kontrak antar-lapisan, backward compatibility
(menambah field boleh, mengubah atau menghapus field jangan).

### 1.2 Kalori personal ✅
**Tujuan:** kalori di `activities` lebih akurat untuk tiap orang, memakai metabolisme istirahat (BMR)
pengguna.

**Aturan yang disepakati:**
1. `heightCm`, `ageYears`, dan `sex` **opsional**, tetapi dikirim **ketiganya atau tidak sama
   sekali**. Kalau hanya sebagian, jawab `400 VALIDATION_ERROR` dan sebutkan field yang kurang.
2. Kalau tidak dikirim, pakai **template**: pria, 170 cm, 25 tahun. `weightKg` tetap wajib dan selalu
   memakai berat asli pengguna.
3. Validasi: `heightCm` 100–250, `ageYears` 13–100, `sex` hanya `"male"` atau `"female"`.
4. Response punya `calorieMethod`: `"personalized"` (dari data pengguna) atau `"standard"` (template).
5. Data ini **hanya dipakai untuk menghitung**. Tidak disimpan dan tidak ditulis ke log.

**Rumus (Mifflin-St Jeor + corrected MET):**
```
BMR pria   = 10 × berat + 6,25 × tinggi − 5 × umur + 5      (kkal/hari)
BMR wanita = 10 × berat + 6,25 × tinggi − 5 × umur − 161
kalori     = MET × (BMR ÷ 24) × durasi (jam)
```

**Dikerjakan:**
1. `domain/activity.ts`: tipe `BodyProfile`, konstanta `STANDARD_BODY`, fungsi `bmrKcalPerDay()`,
   lalu `estimateActivity()` memakai BMR.
2. `application/estimateWalk.ts`: terima profil opsional, isi `calorieMethod`.
3. `interfaces/http/routes/walkPlans.ts`: baca dan validasi 3 field baru (aturan semua-atau-tidak).

**Checkpoint:**
- Tanpa 3 field → `calorieMethod: "standard"`.
- Dengan 3 field → `"personalized"`, dan kalori wanita lebih kecil daripada pria dengan data sama.
- Hanya `heightCm` → `400` dengan `details` untuk `ageYears` dan `sex`.
- `heightCm: 50` → `400`.

**Belajar:** validasi input, aturan bisnis lintas field, nilai default di domain, privasi data
kesehatan.

### 1.3 Rekomendasi trek dari elevasi (fitur tambahan, versi simpel) ✅
**Tujuan:** endpoint `POST /walk-plans/terrain` yang memberi tahu apakah rute cocok dijadikan trek.
Rute landai direkomendasikan. Rute yang naik-turunnya terlalu sering atau terlalu tinggi dibanding
jaraknya tidak direkomendasikan.

**Sumber data:** [Open-Meteo Elevation API](https://open-meteo.com/en/docs/elevation-api). Gratis,
tanpa API key, maksimal 100 titik per request, data DEM Copernicus (resolusi sekitar 90 m). OSM dan
OSRM tidak menyediakan elevasi jalan.

**Cara kerja (versi simpel):**
1. Ambil rute dari OSRM (seperti `estimate`), lalu pakai titik-titik garis rutenya. Kalau lebih dari
   100, ambil merata maksimal 100 titik.
2. Minta elevasi semua titik ke Open-Meteo dalam 1 request.
3. Jumlahkan total naik dan total turun, lalu
   `elevationChangePerKm = (naik + turun) ÷ jarak km`. Satu angka ini mewakili **seberapa sering**
   dan **seberapa tinggi** elevasi berubah, relatif terhadap jarak.
4. Klasifikasi:

   | Level | Naik-turun per km | `recommended` |
   |---|---|---|
   | `flat` Landai | ≤ 20 m | `true` |
   | `moderate` Sedang | ≤ 40 m | `false` (lebih berat) |
   | `hilly` Berbukit | > 40 m | `false` |
5. Kalau Open-Meteo lambat atau mati → `503 ELEVATION_UNAVAILABLE`. Karena endpoint-nya terpisah,
   `estimate` tidak terpengaruh.

**Dikerjakan:**
1. `domain/terrain.ts`: interface `ElevationProvider`, ambang batas, `assessTerrain()`.
2. `domain/errors.ts`: kode `ELEVATION_UNAVAILABLE` (status 503 di `errors.ts` HTTP).
3. `infrastructure/openMeteoElevationProvider.ts`: ACL ke Open-Meteo, timeout 5 detik.
4. `application/assessRouteTerrain.ts`: OSRM → titik → elevasi → penilaian.
5. Handler `POST /walk-plans/terrain` di `routes/walkPlans.ts`, `ELEVATION_BASE_URL` di `config.ts`,
   dan entri baru di daftar endpoint `root.ts`.

**Contoh response:**
```json
{
  "distanceM": 2258,
  "terrain": {
    "level": "flat",
    "label": "Landai",
    "recommended": true,
    "elevationGainM": 8,
    "elevationLossM": 19,
    "elevationChangePerKm": 12,
    "source": "open-meteo"
  }
}
```

**Checkpoint:**
- Rute datar → `flat` dan `recommended: true`.
- Rute menanjak (misalnya ke arah Dago atas) → `moderate` atau `hilly`.
- `ELEVATION_BASE_URL` diarahkan ke URL salah → `terrain` menjawab `503`, `estimate` tetap `200`.

**Belajar:** sumber data eksternal kedua lewat ACL, isolasi kegagalan dengan endpoint terpisah.

### 1.4 Kontrak, dokumentasi, dan deploy ✅
**Tujuan:** kelompok lain tahu bentuk request/response baru, dan versi baru online di STB.

**Dikerjakan:**
1. Rapikan sedikit: perbaiki komentar di `routes/health.ts`.
2. `openapi.yaml`: field baru di `/walk-plans/estimate` dan endpoint `/walk-plans/terrain` beserta skemanya.
3. `backend/README.md`: contoh request/response baru, rumus dan sumbernya, catatan privasi, dan
   **atribusi data**: "Elevation data: Open-Meteo.com (CC BY 4.0)" dan "Routing: OSRM, © OpenStreetMap
   contributors". Buat ulang `README.pdf`.
4. Commit, merge ke `main`, push. Di STB: `git pull` lalu `docker compose up -d --build`.

**Checkpoint:** di `https://inggrisbng2.stei.site/api` (dengan `X-API-Key`), `/walk-plans/estimate`
mengembalikan `activities` dan `calorieMethod`, dan `/walk-plans/terrain` mengembalikan `terrain`.

**Belajar:** kontrak API (OpenAPI), alur rilis (lokal → GitHub → STB).

---

## Fase 2: App menampilkan hasil core 🔨

### 2.1 ApiService mengikuti kontrak baru 🔨
**Tujuan:** tipe TypeScript di app sama dengan response API, supaya salah ketik field langsung
ketahuan saat compile.

**Dikerjakan:** tipe `ActivityEstimate`, `BodyProfile`, `WalkEstimate.activities`, `calorieMethod`,
`TerrainResult`. `estimateWalk()` menerima satu objek input (dengan profil tubuh opsional), dan fungsi
baru `terrain()`.

**File:** `src/services/ApiService.ts`, `src/services/route-service.ts` (menyesuaikan pemanggilan).

**Checkpoint:** `npm run typecheck` lolos, dan layar rute di HP masih tampil seperti sebelumnya.

### 2.2 Profil tubuh di layar Target ⏳
**Tujuan:** pengguna mengisi tinggi, umur, dan jenis kelamin **sekali saja**, lalu dipakai otomatis.

**Dikerjakan:**
1. Tambah `heightCm`, `ageYears`, `sex` (opsional) di tipe profil (`src/state/types.ts`).
2. Form di `src/app/target.tsx` dengan validasi rentang yang sama dengan backend
   (`src/utils/validation.ts`).
3. Teks kecil: "Opsional, membuat estimasi kalori lebih akurat. Tidak disimpan di server."

**Checkpoint:** isi lalu simpan, tutup app, buka lagi, dan data masih ada (AsyncStorage). Nilai di
luar rentang menampilkan pesan error.

**Belajar:** form terkontrol, validasi di sisi klien, state global.

### 2.3 Layar rute: pilih aktivitas ⏳
**Tujuan:** pengguna melihat 3 pilihan dan memilih salah satu.

**Dikerjakan:**
1. `route-service.ts` dan `use-route.ts` meneruskan profil tubuh ke API.
2. Layar rute: 3 kartu (Jalan santai, Lari pelan, Lari sedang) berisi durasi, pace, dan kalori.
   Kartu yang dipilih disorot.
3. Label kecil "Dihitung dari profilmu" kalau `calorieMethod` = `personalized`, atau "Estimasi umum"
   kalau `standard`.
4. Badge trek dari `/walk-plans/terrain`: "Landai, cocok untuk trek" atau "Berbukit, lebih berat".
   Dimuat terpisah. Kalau gagal, badge tidak tampil dan layar rute tetap normal.

**File:** `src/services/route-service.ts`, `src/hooks/use-route.ts`, `src/app/rute/[id].tsx`.

**Checkpoint:** buka rute ke Taman Lansia, 3 kartu tampil. Saat kartu dipilih, angka utama berubah.
Setelah profil diisi, labelnya berubah menjadi "Dihitung dari profilmu". Badge trek muncul.

**Belajar:** komponen yang bisa dipakai ulang, state lokal (`useState`), turunan data.

### 2.4 Titik awal: GPS atau pilih manual ⏳
**Tujuan:** rute dihitung dari posisi sungguhan, atau dari titik yang dipilih pengguna.

**Dikerjakan:**
1. Pasang `expo-location` (`npx expo install expo-location`), lalu tambahkan teks izin di `app.json`.
2. Hook `use-start-location.ts` dengan pilihan:
   - **Lokasi saya (GPS):** minta izin, lalu ambil koordinat.
   - **Pilih manual:** pilih dari daftar titik awal.
   - Izin ditolak atau GPS gagal → otomatis kembali ke pilihan manual dengan pesan yang ramah.
3. Pemilih titik awal di layar rute, misalnya "Dari: Lokasi saya ▾".

**Checkpoint:** di HP lewat Expo Go, izinkan lokasi, dan jaraknya berubah sesuai posisi. Tolak izin,
app tidak crash, dan pilihan manual muncul.

**Belajar:** izin perangkat, kode async dengan fallback, hook buatan sendiri.

### 2.5 Pilih destinasi ⏳
**Tujuan:** tujuan dipilih dari daftar tempat. Sementara dari `places.ts`, nanti dari API Salma
(Fase 4).

**Dikerjakan:** jarak di daftar "Tempat di sekitar" dihitung dari titik awal yang aktif, bukan angka
tetap.

**Checkpoint:** ganti titik awal, lalu urutan jarak di daftar ikut berubah.

---

## Fase 3: Akun dan data pengguna ⏳

Bonus TST +10% (JWT + API key, pengguna hanya bisa mengakses datanya sendiri).

### 3.1 Skema database PocketBase ⏳
**Tujuan:** tabel `users`, `targets`, `walk_plans` dibuat lewat **migration** (file di repo),
bukan diklik manual, supaya laptop dan STB selalu sama.

**Checkpoint:** setelah `docker compose up -d --build` di STB, ketiga koleksi muncul di admin
PocketBase.

### 3.2 Register dan login (JWT) ⏳
`POST /auth/register`, `POST /auth/login`, middleware `requireUser`. Password di-hash.

**Checkpoint:** login benar → dapat token. Token salah → `401`.

### 3.3 Profil dan target ⏳
`GET/PATCH /me`, `GET/PUT /targets` (berat, target berat, target jalan harian).

### 3.4 Rencana jalan dan progres ⏳
`POST/GET /walk-plans`, `GET /walk-plans/{id}`, `PATCH /walk-plans/{id}/complete`,
`GET /progress/today`. Pengguna hanya bisa melihat datanya sendiri (`403` kalau milik orang lain).

**Checkpoint:** buat rencana, tandai selesai, lalu `progress/today` bertambah.

### 3.5 App memakai akun sungguhan ⏳
Login nyata (token disimpan aman), tombol "Mulai jalan" dan "Selesai", progres harian di beranda.

**Belajar:** autentikasi vs otorisasi, JWT, hashing password, kepemilikan data.

---

## Fase 4: Integrasi kelompok lain ⏳

Detail menyusul setelah kontrak API Salma dan Dani diketahui.

### 4.1 Kesepakatan tertulis ⏳
Endpoint, format, auth, dan batas pemanggilan dari tiap kelompok. Dicatat di README kedua pihak.

### 4.2 Maps kelompok Salma → daftar tempat ⏳
Ganti `src/data/places.ts`. Lewat ACL (ubah format mereka ke format kita), dengan timeout, cache,
dan fallback.

### 4.3 Gizi kelompok Dani → ide makan ⏳
Ganti data tiruan di `src/data/recipes.ts`, juga dengan ACL dan fallback.

### 4.4 Layanan integrasi dan bukti ⏳
Alur gabungan: tempat (Salma) → rute dan kalori (kita) → makanan (Dani). Log setiap pemanggilan
(waktu, endpoint, status, durasi) sebagai bukti. README.txt untuk layanan integrasi.

**Checkpoint:** matikan satu API lain (atau arahkan ke URL salah), app tetap jalan dengan pesan yang
jelas.

---

## Fase 5: Kualitas ⏳

### 5.1 Unit test ⏳
Jest untuk fungsi murni: `domain/activity.ts` (backend), `src/utils/` (app), dan `ApiService`
dengan `fetch` tiruan.

### 5.2 Uji fungsional dan integrasi ⏳
Tabel uji: skenario, langkah, hasil yang diharapkan, hasil nyata, status. Termasuk skenario API mati,
`401`, `429`, dan data kosong.

### 5.3 Perapian backend ⏳
- Dockerfile: `npm ci --omit=dev` di tahap akhir, supaya image lebih kecil.
- Ganti nama `priority()` di `config.ts` menjadi `requiredEnv()`.
- CORS di gateway, kalau ada kelompok yang memanggil dari browser.

---

## Fase 6: Rilis dan pengumpulan ⏳

### 6.1 Branding ⏳
Ikon dan splash bertema FullyFilled/Nyam di `app.json`.

### 6.2 APK release ⏳
`eas.json`, build profil `preview` (APK) lewat EAS. Coba **sedini mungkin** karena antrean build
gratis bisa lama. Nama file akhir: `Aplikasi_Release.apk`.

### 6.3 Dokumen akhir ⏳
README app (cara menjalankan, akun demo), `backend/README.pdf` final, laporan testing `.pdf`,
README.txt layanan integrasi.

### 6.4 Video dan pengumpulan ⏳
Video (kedua anggota tampil), lalu kumpulkan semua berkas sesuai checklist di
[PENGEMBANGAN.md bagian 13](PENGEMBANGAN.md#13-checklist-pengumpulan-dan-penilaian).

**Checkpoint akhir:** APK terpasang di HP, alur gabungan berjalan memakai URL https publik, dan
semua berkas di checklist sudah terkumpul.
