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
| 3 | Akun dan data pengguna: login, simpan rencana, progres harian | ✅ Selesai (lokal), tinggal deploy STB |
| 4 | Integrasi kelompok lain (Wisata jalan kaki NusaJalur, Gizi Intakely) | 🔨 Backend selesai, tinggal frontend 4.2 + bukti 4.4 |
| 5 | Kualitas: testing dan perapian | ⏳ |
| 6 | Rilis: APK, dokumen akhir, video, pengumpulan | ⏳ |

Tenggat: **API Registry 29 Nov 2026**, **pengumpulan final 13 Des 2026, 23.59 WIB** (Edunex).

**Posisi sekarang → revisi asisten 8 Des (frontend), lihat [2.8](#28-revisi-asisten-8-des-khusus-frontend-)**.
Lalu Fase 4.2 (lokasi wisata dari API NusaJalur, sudah diuji 8 Des).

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

### 2.1 ApiService mengikuti kontrak baru ✅
**Tujuan:** tipe TypeScript di app sama dengan response API, supaya salah ketik field langsung
ketahuan saat compile.

**Dikerjakan:** tipe `ActivityEstimate`, `BodyProfile`, `WalkEstimate.activities`, `calorieMethod`,
`TerrainResult`. `estimateWalk()` menerima satu objek input (dengan profil tubuh opsional), dan fungsi
baru `terrain()`.

**File:** `src/services/ApiService.ts`, `src/services/route-service.ts` (menyesuaikan pemanggilan).

**Checkpoint:** `npm run typecheck` lolos, dan layar rute di HP masih tampil seperti sebelumnya.

### 2.2 Profil tubuh di layar Target ✅
**Tujuan:** pengguna mengisi tinggi, umur, dan jenis kelamin **sekali saja**, lalu dipakai otomatis.

**Dikerjakan:**
1. `src/state/types.ts`: `Profile.body: BodyProfile | null`.
2. `src/state/storage.ts`: profil lama di HP (belum punya `body`) di-upgrade menjadi `body: null`.
3. `src/utils/validation.ts`: `parseBody()` dengan aturan yang sama dengan backend (rentang, dan
   diisi ketiganya atau dikosongkan semua).
4. `src/app/(tabs)/target.tsx`: bagian "Data tubuh (opsional)" berisi input tinggi dan umur, chip
   jenis kelamin, serta teks privasi.

**Checkpoint:** isi lalu simpan, tutup app, buka lagi, dan data masih ada (AsyncStorage). Nilai di
luar rentang atau isian yang hanya sebagian menampilkan pesan error dan tombol simpan nonaktif.
Mengosongkan ketiganya boleh disimpan.

**Belajar:** form terkontrol, validasi di sisi klien, state global.

### 2.3 Layar rute: pilih aktivitas ✅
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

### 2.4 Titik awal: GPS atau pilih manual ✅
**Tujuan:** rute dihitung dari posisi sungguhan, atau dari titik yang dipilih pengguna.

**Dikerjakan:**
1. Pasang `expo-location` (`npx expo install expo-location`), lalu tambahkan teks izin di `app.json`.
2. `src/data/places.ts`: daftar titik awal manual `START_POINTS` (Cihapit sebagai bawaan).
3. State global `startChoice` (`{ mode: 'gps' }` atau `{ mode: 'manual', pointId }`), disimpan di
   AsyncStorage: `types.ts`, `reducer.ts`, `storage.ts`, `app-state.tsx`.
4. Hook `use-start-location.ts`:
   - **Lokasi saya (GPS):** minta izin, pakai posisi terakhir bila masih baru, lalu ambil posisi
     sekarang dengan batas waktu 8 detik.
   - **Pilih manual:** koordinat dari `START_POINTS`.
   - Izin ditolak atau GPS gagal → otomatis memakai titik bawaan dengan pesan yang ramah.
5. `use-route.ts`, `use-terrain.ts`, `route-service.ts` menerima `origin`, tidak lagi selalu Cihapit.
6. Tampilan: `src/components/start-picker.tsx` ("Dari: … · Ganti" + pop-up pilihan) di layar rute.

**Checkpoint:** di HP lewat Expo Go, izinkan lokasi, dan jaraknya berubah sesuai posisi. Tolak izin,
app tidak crash, dan muncul pesan "Sementara memakai Cihapit". Pilih titik manual lain, jaraknya
berubah, dan pilihan tetap tersimpan setelah app ditutup.

**Belajar:** izin perangkat, kode async dengan fallback, hook buatan sendiri.

### 2.5 Pilih destinasi ✅
**Tujuan:** tujuan dipilih dari daftar tempat. Sementara dari `places.ts`, nanti dari API NusaJalur
(Fase 4).

**Dikerjakan:**
1. `src/data/places.ts`: `distanceBetweenM()` (rumus haversine, jarak garis lurus di permukaan bumi)
   dan `searchPlaces(category, radiusKm, origin)` yang menghitung ulang jarak dari `origin`.
2. Layar Sekitar memakai `useStartLocation()` dan `StartPicker` yang sama dengan layar rute. Tombol
   "Ubah lokasi" yang dulu hanya menampilkan "belum tersedia" diganti pemilih titik awal.

**Checkpoint:** ganti titik awal, lalu urutan jarak di daftar ikut berubah. Contoh: titik awal di
dekat Gedung Sate → Taman Lansia (±300 m), Taman Cikapayang (±780 m), Taman Pustaka Bunga (±1,4 km).
Titik awal di dekat Alun-alun → tidak ada taman dalam 2 km, dan "Cari lebih jauh" menampilkannya.

> Catatan revisi (2.7): daftar titik awal manual (`START_POINTS`) di 2.4 sudah dihapus dan diganti
> menandai titik awal langsung di peta.

### 2.6 Revisi: peta OpenStreetMap asli, mode Olahraga dan Wisata 🔨
**Tujuan:** peta ilustrasi diganti peta sungguhan. Pengguna bisa menaruh titik akhir sendiri dengan
mengetuk peta (mode Olahraga). Mode Wisata menampilkan tempat jalan kaki di peta, sementara dari data
contoh dan nanti dari API NusaJalur (Fase 4.2).

**Dikerjakan:**
1. Paket `react-native-webview` (`npx expo install react-native-webview`).
2. `src/components/osm-map/`: peta **Leaflet** dengan ubin resmi **OpenStreetMap**
   (`tile.openstreetmap.org`, atribusi "© OpenStreetMap contributors"). HP memakai WebView
   (`index.tsx`, `baseUrl` = domain kelompok sebagai Referer sesuai kebijakan ubin OSM), web memakai
   iframe (`index.web.tsx`). Aplikasi mengirim penanda dan garis rute lewat `window.update(state)`,
   peta mengirim balik ketukan (`press`, `marker`).
3. `route-service.ts`: tujuan rute sekarang `RouteDestination` (tempat dari daftar **atau** titik
   bebas `/rute/titik?lat=…&lng=…`). `RouteResult.geometry` membawa garis rute OSRM untuk digambar.
4. Layar rute: peta asli dengan titik awal (hijau), titik akhir (oranye), dan garis rute. Untuk titik
   bebas: tanpa tombol favorit dan tanpa petunjuk langkah contoh.
5. Layar Sekitar: pilihan mode **Olahraga** (peta + ketuk untuk titik akhir + "Lihat rute, pace &
   kalori") dan **Wisata** (kategori, penanda tempat di peta, daftar tempat).

**Checkpoint:**
- Di HP: tab Sekitar menampilkan peta OSM dengan titik awal. Ketuk peta, penanda oranye muncul, lalu
  "Lihat rute, pace & kalori" membuka layar rute dengan garis rute dari titik awal ke titik itu.
- Mode Wisata: penanda tempat muncul, dan mengetuk penanda membuka rute ke tempat itu.
- Sudah dicek di browser (web): peta OSM, ketuk untuk titik akhir, mode Wisata. Layar rute di web
  masih gagal memanggil API karena gateway belum mengirim header CORS (khusus browser, HP tidak
  terpengaruh).

**Belajar:** WebView dan komunikasi dua arah lewat pesan, file khusus platform (`.web.tsx`),
kebijakan pemakaian ubin peta dan atribusi, parameter rute dinamis.

### 2.7 Revisi: titik awal ditandai di peta 🔨
**Tujuan:** daftar titik awal tetap (Cihapit, Kampus ITB, Gedung Sate, Alun-alun) dihapus. Titik awal
sekarang hanya dua pilihan: **GPS HP**, atau **ditandai sendiri dengan mengetuk peta**.

**Dikerjakan:**
1. `src/state/types.ts`: `StartChoice = { mode: 'gps' } | { mode: 'manual'; lat; lng }`.
2. `src/state/storage.ts`: data lama berformat `pointId` (daftar titik) otomatis kembali ke GPS.
3. `src/data/places.ts`: `START_POINTS` dan `findStartPoint` dihapus.
4. `src/hooks/use-start-location.ts`: mode manual memakai lat/lng yang ditandai, dengan label
   "Titik pilihanmu di peta". GPS gagal → titik bawaan Bandung + saran "tandai titik awalmu di peta".
5. `src/components/start-picker.tsx`: pop-up berisi "Lokasi saya" dan "Tandai di peta". Opsi kedua
   membuka peta; ketuk untuk menaruh penanda, lalu "Pakai titik ini".

**Checkpoint:** Ganti → Tandai di peta → ketuk peta → Pakai titik ini → tombol menjadi "Dari: Titik
pilihanmu di peta", peta pindah ke titik itu, dan pilihan tetap ada setelah app ditutup. Sudah dicek
di browser.

### 2.8 Revisi asisten 8 Des (khusus frontend) ⏳
**Tujuan:** menjalankan masukan asisten. Semua revisi ini dikerjakan **di app saja**: **backend tidak
diubah**, dan **tidak ada endpoint baru**. Endpoint yang dipakai sudah ada semua:

| Kebutuhan | Endpoint (sudah ada) |
|---|---|
| Gizi bahan (API Intakely) | `GET /api/nutrition?q=<kata kunci USDA>` → gizi **per 100 g** |
| Mulai jalan | `POST /api/walk-plans` |
| Sampai finish | `PATCH /api/walk-plans/:id/complete` → `{ walkPlan, progress }` |
| Progres hari ini | `GET /api/progress/today` |

Kerjakan berurutan **R1 → R7**. Setiap bagian bisa dicek sendiri sebelum lanjut. Kerjakan R1 dulu,
karena field yang dihapus di R1 dipakai di banyak layar.

#### R1. Hapus data profil yang tidak dipakai lagi
Revisi meminta "Bahan hari ini", "Suka gerak yang mana?", dan "Pengingat" dihapus. **Pantangan makan
tetap ada.**
1. `src/state/types.ts`: hapus `ingredients`, `activities`, `reminders` dari `Profile`, dan hapus tipe
   `Reminders`.
2. `src/state/storage.ts` dan `src/state/app-state.tsx`: hapus baris yang mengisi tiga field itu.
   Data lama di HP yang masih punya field itu tidak masalah, karena field yang tidak dikenal cukup
   diabaikan.
3. `src/data/options.ts`: hapus `INGREDIENT_OPTIONS` dan `ACTIVITY_OPTIONS`. `RESTRICTION_OPTIONS`
   tetap dipakai.
4. Jalankan `npx tsc --noEmit`. Semua error yang muncul menunjuk ke tempat yang masih memakai field
   lama, dan tempat itu diperbaiki di R2–R6. Daftar file yang kena: `target.tsx`, `sekitar.tsx`,
   `index.tsx`, `ide-makan.tsx`, `resep/[id].tsx`, `favorit.tsx`, `utils/target.ts`,
   `utils/recommend.ts`, `kenalan.tsx`, `notifikasi.tsx`.

#### R2. Halaman Target (revisi 7)
File: `src/app/(tabs)/target.tsx`
- Hapus `ChipGroup` "Bahan hari ini" dan "Suka gerak yang mana?", beserta state `ingredients` dan
  `activities`.
- Hapus bagian "Pengingat" (`REMINDERS`, state `reminders`, `Switch`, dan teks "Pilihan pengingat
  sudah tersimpan…").
- **Pantangan makan tetap ada.**
- `saveProfile({ currentKg, goalKg, restrictions, body })`.

**Checkpoint:** halaman Target hanya berisi berat, data tubuh, dan pantangan. Simpan → buka ulang app
→ nilainya tetap ada.

#### R3. Sekitar: hapus "Ide gerak ringan" (revisi 1)
File: `src/app/(tabs)/sekitar.tsx`. Hapus `SectionTitle` "Ide gerak ringan" dan dua `ListRow` di
bawahnya (Jalan santai 15 menit, Peregangan ringan). Hapus juga import yang tidak terpakai lagi.

#### R4. Pilih lokasi awal yang lebih enak dipakai (revisi 2)
File: `src/components/start-picker.tsx`. Masalah sekarang: pengguna harus melewati dua langkah
(menu → peta), dan tombol "Dari: …" tidak memperlihatkan lokasinya.

Usulan (desain akhirnya bebas):
- Pop up **langsung membuka peta** (tanpa langkah menu). Di atas peta ada tombol mengambang
  **"📍 Pakai lokasi saya"** (GPS). Ketuk peta untuk menaruh titik, lalu tombol bawah "Pakai titik
  ini".
- Tombol "Dari: …" diganti **kartu kecil**: peta mini setinggi sekitar 90 px yang tidak bisa diketuk,
  dengan penanda titik awal, label "Lokasi saya" / "Titik pilihanmu", dan tombol "Ganti".
- Saat GPS mencari lokasi, tampilkan skeleton di peta mini, bukan teks saja.

Data dan hook tidak berubah: tetap `StartChoice` dan `useStartLocation`.

#### R5. Ide Makan: katalog menu + gizi dari API Intakely (revisi 5, 6, 9, 10)
**Konsep:** menu dan bahannya **di-hardcode** di app, sedangkan angka gizi **tidak** ditulis
manual. Saat menu diklik, pop up memanggil API Intakely untuk tiap bahan, lalu totalnya dihitung di app:

```
gizi bahan = gizi per 100 g × gram / 100
total menu = jumlah gizi semua bahan
```

1. `src/data/recipes.ts`:
   - `RecipeItem` jadi `{ name, grams, usda }`. Contoh: `{ name: 'Tempe', grams: 100, usda: 'tempeh' }`.
   - Hapus `kcal`, `proteinG`, `carbsG`, `fatG`, dan `grams` dari `Recipe` (angka hardcoded).
     Berat porsi = jumlah `grams` bahan.
   - Isi katalog dengan menu populer Indonesia (contoh di tabel bawah).
2. `src/data/usda-names.ts`: **hapus**, karena kata kunci USDA sekarang ada di tiap bahan (`usda`).
3. `src/hooks/use-ingredient-nutrition.ts`: terima `recipe.items`, panggil
   `ApiService.nutrition(item.usda)` untuk tiap bahan, ambil item pertama yang `caloriesKcal`-nya
   bukan `null`, kalikan `grams / 100`, lalu jumlahkan. Batas API Intakely 10 request/detik, jadi satu
   menu (3–6 bahan) aman. Bahan yang tidak ditemukan ditampilkan sebagai "–" dan tidak ikut
   dijumlah. Gagal → status `unavailable` (pesan "Data gizi sedang tidak tersedia").
4. `src/app/(tabs)/ide-makan.tsx`:
   - Hapus bagian "Bahanmu" dan teks "Disusun dari bahanmu…".
   - Tampilkan **seluruh katalog** (menu yang kena pantangan tetap disaring). Hapus urutan "Paling
     cocok". Pencarian nama menu boleh tetap ada.
   - Hapus filter yang memakai angka gizi hardcoded ("Tinggi protein", "< 300 kkal").
   - Pop up `MealSheet` saat menu diklik: panggil hook di langkah 3, lalu tampilkan total kalori,
     protein, lemak, karbo per porsi + tabel per bahan + atribusi "USDA FoodData Central, lewat API
     Intakely". Selama memuat, tampilkan skeleton.
5. `src/utils/recommend.ts`: sederhanakan jadi saring pantangan saja (tanpa `ownedCount`).
6. `src/app/resep/[id].tsx`, `src/components/cards.tsx` (`MenuCard`, `Macros`, `Ingredients`):
   hapus pemakaian angka gizi hardcoded dan bahan yang "dimiliki". Gizi diambil dari hook yang sama.

Contoh katalog (kata kunci USDA sudah disiapkan, cek hasilnya di server asli):

| Menu | Bahan (gram → kata kunci USDA) | Pantangan |
|---|---|---|
| Nasi goreng telur | Nasi 200 → `rice white cooked`, Telur 50 → `egg whole raw`, Bawang merah 10 → `shallots raw`, Bawang putih 5 → `garlic raw`, Minyak 10 → `vegetable oil` | Telur |
| Gado-gado | Kol 50 → `cabbage raw`, Tauge 50 → `mung bean sprouts raw`, Kentang 75 → `potato boiled`, Tahu 50 → `tofu`, Telur rebus 50 → `egg whole hard-boiled`, Bumbu kacang 40 → `peanut butter` | Telur, Kedelai |
| Soto ayam | Dada ayam 100 → `chicken breast raw`, Nasi 150, Tauge 30, Telur rebus 50, Bawang putih 5 | Telur |
| Sate ayam + lontong | Dada ayam 100, Lontong 150 → `rice white cooked`, Bumbu kacang 30 | – |
| Ayam bakar + nasi | Dada ayam 120, Nasi 150, Timun 50 → `cucumber raw` | – |
| Ikan kembung bakar | Ikan kembung 120 → `mackerel raw`, Nasi 150, Tomat 30 → `tomatoes raw` | Seafood |
| Tumis kangkung | Kangkung 150 → `water spinach raw`, Bawang putih 5, Bawang merah 10, Cabai 5 → `hot chili peppers red raw`, Minyak 10 | – |
| Sayur asem | Labu siam 60 → `chayote raw`, Jagung 50 → `sweet corn raw`, Kacang panjang 40 → `yardlong bean raw`, Tomat 30 | – |
| Tempe bacem | Tempe 100 → `tempeh`, Gula merah 10 → `brown sugar`, Bawang putih 5 | Kedelai |
| Capcay | Brokoli 50 → `broccoli raw`, Wortel 40 → `carrots raw`, Kol 50, Sawi 50 → `bok choy raw`, Bawang putih 5, Minyak 10 | – |

**Checkpoint:** klik Tempe bacem → pop up menampilkan sekitar 238 kkal (Tempe 192 + Gula merah 38 +
Bawang putih 7,5). Matikan internet → pop up menampilkan pesan "tidak tersedia", dan daftar menu
tetap tampil.

#### R6. Beranda lebih ringkas (revisi 4)
File: `src/app/(tabs)/index.tsx`. Usulan isi yang **disisakan**, dari atas ke bawah:
1. Hero "Hai, …!" (tombolnya boleh tetap ke Ide Makan).
2. Kartu target "Menuju X kg" (ganti `StatRow` Sekarang/Target/Jalan kaki yang isinya sama).
3. `ProgressCard` (progres jalan hari ini dari server).
4. Dua tombol pintas: **"Mulai jalan"** (ke Sekitar) dan **"Lihat menu"** (ke Ide Makan).

Yang **dihapus**: "Rencana hari ini" (isinya "Pilih bahan", yang sudah tidak ada), "Ide hari ini",
"Dekat kamu", `NyamSays` minum, dan kartu "Perjalanan Nyam". Kalau tim mau mempertahankan salah satu
(misalnya Perjalanan Nyam sebagai maskot), cukup satu saja.

#### R7. Mode jalan layar penuh (revisi 3)
**Alur:** layar rute → "Mulai jalan/lari" → **layar penuh berisi peta** → sampai finish **atau**
berhenti di tengah → pop up.

1. **Layar baru** `src/app/jalan/[id].tsx` (tanpa dock, tanpa scroll). Dibuka dari tombol "Mulai
   jalan/lari" di `rute/[id].tsx` setelah `POST /walk-plans` berhasil. Kirim id rencana dan garis
   rute (atau simpan di state) ke layar ini.
2. **Lacak posisi:** `Location.watchPositionAsync({ accuracy: Location.Accuracy.High, distanceInterval: 5 }, cb)`
   dari `expo-location` (sudah terpasang). Hentikan langganannya (`subscription.remove()`) saat
   layar ditutup.
3. **Garis sisa jarak:** dari `route.geometry`, cari titik garis yang paling dekat dengan posisi
   pengguna, lalu gambar **hanya potongan dari titik itu sampai finish** di `OsmMap` (`line`). Garis
   jadi memendek saat pengguna berjalan. Posisi pengguna memakai penanda `kind: 'origin'`. Tampilkan
   juga kartu kecil di atas peta: **sisa jarak**, **jarak ditempuh**, dan **waktu berjalan**. Jarak
   antartitik dihitung dengan rumus haversine (fungsi kecil di file yang sama).
4. **Kalori di app:** `kalori = route.caloriesKcal × jarakDitempuh / route.distanceMeters`
   (proporsional, cukup untuk tugas).
5. **Sampai finish** (jarak ke tujuan < 30 m): panggil `ApiService.completeWalkPlan(planId)`, lalu
   tampilkan **pop up achievement** (pakai `Sheet` + `Nyam mood="happy"` dengan `celebrateKey`): "Kamu sampai!
   🎉", kalori yang terbakar (`walkPlan.caloriesKcal`), jarak, waktu, dan progres hari ini
   (`progress.walkedM / dailyTargetM`).
6. **Berhenti di tengah jalan** (tombol "Akhiri" + konfirmasi): **jangan panggil `complete`**. Pop up
   berisi "Lumayan, kamu sudah jalan X m", kalori dari langkah 4, dan tombol "Kembali". Progres hari
   ini **tidak bertambah** (sesuai keputusan: backend tidak diubah).
7. `src/hooks/use-walk-session.ts`: tombol "Selesai, sudah sampai" di layar rute tidak dipakai lagi,
   karena penyelesaian dipindah ke layar jalan.

**Checkpoint:**
- Di HP: Mulai jalan → peta layar penuh, penanda bergerak mengikuti langkah, dan garis memendek.
- Untuk uji tanpa jalan sungguhan: pilih rute pendek (sekitar 50 m), atau di emulator Android pakai
  *Extended controls → Location* untuk memindahkan posisi.
- Sampai finish → pop up achievement, dan `GET /api/progress/today` bertambah. Akhiri di tengah →
  pop up kalori, dan progres tidak berubah.

**API NusaJalur:** sudah hidup dan sudah diuji (8 Des). Revisi mode Wisata ada di
[Fase 4.2](#42-wisata-jalan-kaki-nusajalur--mode-wisata-).

---

## Fase 3: Akun dan data pengguna ✅

Bonus TST +10% (JWT + API key, pengguna hanya bisa mengakses datanya sendiri).

**Rancangan (disepakati 29 Nov):** kata sandi disimpan dan dicek oleh koleksi bawaan PocketBase
`users` (otomatis di-hash). JWT dibuat dan diperiksa oleh core-service (`JWT_SECRET`). core-service
mengakses PocketBase dengan akun superuser, dan aturan "hanya data milik sendiri" dijaga di
core-service berdasarkan `userId` di JWT. PocketBase tetap tertutup dari internet.

### 3.1 Setup: superuser, migration, rahasia, paket JWT ✅
**Tujuan:** database dan kunci siap sebelum menulis kode login.

**Dikerjakan:**
1. Superuser PocketBase:
   `docker compose exec pocketbase /pb/pocketbase superuser upsert EMAIL PASS --dir=/pb/pb_data`
   (laptop **dan** STB).
2. `backend/pocketbase/pb_migrations/1795900000_create_profiles_walk_plans.js`, di-mount ke
   `/pb/pb_migrations` lewat `docker-compose.yml`. PocketBase menjalankannya otomatis saat start.
   - `profiles`: `user` (unik), `currentKg`, `goalKg`, `heightCm`, `ageYears`, `sex`,
     `dailyWalkTargetM`.
   - `walk_plans`: `user`, `destinationName`, `origin`, `destination`, `distanceM`, `activity`,
     `durationMin`, `caloriesKcal`, `status` (`planned`/`completed`), `completedAt`.
   - `users` bawaan PocketBase sudah punya `email`, `password` (ter-hash), dan `name`.
   - Semua aturan API `null`: hanya superuser (core-service) yang bisa membaca dan menulis.
3. `backend/.env` (laptop dan STB): `PB_ADMIN_EMAIL`, `PB_ADMIN_PASSWORD`, `JWT_SECRET`, diteruskan
   ke core-service di `docker-compose.yml`. Nama variabelnya juga ditulis di `.env.example`.
4. `npm i jsonwebtoken` dan `npm i -D @types/jsonwebtoken` di `core-service`.

**Catatan:** angka yang tidak diisi tersimpan sebagai `0` di PocketBase (bukan kosong), jadi
core-service memperlakukan `0` sebagai "belum diisi".

**Checkpoint:** admin UI `http://127.0.0.1:8093/_/` bisa login dengan superuser, dan koleksi
`profiles` serta `walk_plans` muncul. Migration sudah diuji di PocketBase 0.40.6 sementara (29 Nov).

### 3.2 Register dan login (JWT) ✅
- `infrastructure/pocketbase/pocketBaseClient.ts`: klien REST PocketBase, login superuser sekali lalu
  token disimpan 30 menit. Error jaringan → `503 DATABASE_UNAVAILABLE`.
- `infrastructure/pocketbase/repositories.ts`: `users`, `profiles`, `walk_plans` (ACL: format
  PocketBase tidak keluar dari folder ini; angka `0` → `null`).
- `infrastructure/jwt.ts`: `signToken` (HS256, berlaku 7 hari, `sub` = ID pengguna), `verifyToken`.
- `application/account.ts` + `routes/account.ts`: `POST /api/auth/register` (201) dan
  `POST /api/auth/login`. Kata sandi dicek oleh PocketBase (tersimpan ter-hash).
- `interfaces/http/requireUser.ts`: wajib `Authorization: Bearer <JWT>`, ID pengguna disimpan di
  `res.locals.userId`.

### 3.3 Profil ✅
`GET /api/me` (akun + profil) dan `PUT /api/me/profile` (berat sekarang, target, data tubuh
semua-atau-tidak, target jalan harian; `null` = dikosongkan).

### 3.4 Rencana jalan dan progres ✅
- `POST /api/walk-plans` `{ origin, destination, destinationName?, activity }`: jarak, durasi, dan
  kalori **dihitung ulang di server** memakai berat dan data tubuh dari profil (bukan dipercaya dari
  app). Profil tanpa berat → `422 PROFILE_INCOMPLETE`.
- `GET /api/walk-plans?status=&limit=`: riwayat milik sendiri.
- `PATCH /api/walk-plans/{id}/complete`: hanya pemilik (`403 FORBIDDEN`), hanya sekali
  (`409 WALK_PLAN_ALREADY_COMPLETED`), mengembalikan rencana + progres terbaru.
- `GET /api/progress/today`: total jarak, kalori, jumlah selesai, sisa target (zona waktu
  Asia/Jakarta, target bawaan 3 km).

**Diuji 29 Nov (lokal, 17 skenario):** daftar 201, email ganda 409, sandi salah 401, tanpa token 401,
token palsu 401, profil, data tubuh sebagian 400, simpan rencana jog 2.258 m / 138 kkal, progres 0 →
2.258 m, selesai dua kali 409, pengguna lain menyelesaikan rencana orang 403, pengguna lain melihat
daftar kosong, simpan tanpa berat 422.

### 3.5 App memakai akun sungguhan ✅
- `ApiService`: `register`, `login`, `me`, `updateProfile`, `createWalkPlan`, `completeWalkPlan`,
  `progressToday`; header `Authorization` otomatis; token ditolak → keluar otomatis.
  `EXPO_PUBLIC_API_BASE_URL` (opsional) untuk menguji backend lokal.
- `src/services/auth-service.ts`, layar Masuk dan Daftar memanggil API (pesan error dari server).
- State: `User` punya `id` dan `token`; sesi tiruan lama otomatis diminta masuk lagi. Saat masuk,
  profil dari server mengisi profil lokal. "Simpan target" juga mengirim profil ke akun.
- Layar rute: "Mulai jalan/lari" → simpan rencana; "Selesai, sudah sampai" → progres hari ini.
- Beranda: kartu "Jalan hari ini" dari `GET /progress/today`, diperbarui setiap layar dibuka.
- Gateway: header **CORS** supaya versi web bisa memanggil API.

**Diuji di browser (29 Nov, backend lokal):** sandi salah → "Email atau kata sandi salah."; akun demo
masuk dan profil 68 → 62 kg terisi dari server; rute ke Taman Lansia dengan garis rute di peta;
Mulai jalan → tersimpan; Selesai → "594 m dari 3 km, 29 kkal"; beranda menampilkan 1× selesai;
Simpan target → "Tersimpan juga di akunmu."

**Branch khusus STB: `deploy/backend`** (dibuat 29 Nov). Isinya hanya folder `backend/` dari `main`,
supaya kode app, aset, dan dokumen tidak ikut ke STB. Branch ini **tidak diedit langsung**. Setelah
perubahan backend masuk ke `main` dan di-push, perbarui dari laptop (Git Bash, root repo):
`bash scripts/update-deploy-branch.sh --push`. Pindah STB ke branch ini cukup sekali:
`cd /opt/FullyFilled && git fetch origin && git checkout -b deploy/backend origin/deploy/backend`
(folder app hilang dari STB, `backend/.env` dan volume database tetap aman).

**Deploy ke STB (wajib sebelum dipakai di HP):**
1. `git pull` di `/opt/FullyFilled` (branch `deploy/backend`).
2. `backend/.env` STB: isi `PB_ADMIN_EMAIL`, `PB_ADMIN_PASSWORD`, `JWT_SECRET` (buat yang **berbeda**
   dari laptop) dan `INTAKELY_PARTNER_KEY`.
3. `docker compose up -d --build` (migration berjalan otomatis), lalu
   `docker compose exec pocketbase /pb/pocketbase superuser upsert <PB_ADMIN_EMAIL> <PB_ADMIN_PASSWORD> --dir=/pb/pb_data`.
4. Daftarkan akun demo sekali: `POST /api/auth/register`
   `{"name":"Demo","email":"demo@fullyfilled.app","password":"Demo1234","weightKg":68}`.

**Belajar:** autentikasi vs otorisasi, JWT, hashing password, kepemilikan data, migration database,
CORS.

---

## Fase 4: Integrasi kelompok lain 🔨

Detail menyusul setelah kontrak API NusaJalur dan Intakely diketahui.

### 4.1 Kesepakatan tertulis ⏳
Endpoint, format, auth, dan batas pemanggilan dari tiap kelompok. Dicatat di README kedua pihak.

### 4.2 Wisata jalan kaki NusaJalur → mode Wisata 🔨
**Tujuan:** mode **Wisata** di tab Sekitar menampilkan **lokasi wisata jalan kaki yang benar-benar
ada** dari API NusaJalur, menggantikan data contoh.

**Hasil uji API NusaJalur (8 Des):**
- Base URL `https://matchabaobei.stei.fun/api/v1`. Dokumentasi: `https://matchabaobei.stei.fun/api/docs`
  dan `/api/openapi.json`.
- Endpoint biasa (`/trails`, `/trails/{id}`, …) butuh **login akun** (Bearer). **Kita tidak memakai
  ini**, dan inilah penyebab `/api/trails` kita selama ini `503`.
- Untuk antarkelompok, NusaJalur menyediakan **2 endpoint `X-API-Key`** (kunci dari NusaJalur, **hanya di
  `backend/.env`** sebagai `SALMA_API_KEY`):

| Endpoint NusaJalur | Isi | Dipakai? |
|---|---|---|
| `GET /public/destinations-nearby?lat=&lon=&radius_m=` (bawaan 1000 m) | Titik wisata terdekat **lengkap dengan koordinat**: taman, kuliner, heritage, sejarah, … + trek asalnya + UMKM dan promonya | ✅ **Ya**, inti mode Wisata |
| `GET /public/measured-trails?min_kcal=&max_kcal=` | 20 trek Bandung dengan jarak, durasi, langkah, kalori, kesulitan. Dibuat NusaJalur khusus untuk kelompok Health & Wellbeing, tapi **tanpa koordinat** | ✅ **Ya**, daftar "Rute wisata terukur" dengan saring kalori |

Endpoint NusaJalur lain (`/trails`, `/passes`, `/users/...`) **tidak dipakai**.

Contoh satu titik dari `destinations-nearby` (lokasi Cihapit, ditemukan 14 titik dalam 1 km):

```json
{ "waypoint_id": "wp-cilaki-03", "name": "Taman Cibeunying", "category": "taman",
  "description": "Taman kota teduh dengan pohon-pohon besar dan jalur jalan kaki.",
  "lat": -6.90522, "lon": 107.62445, "distance_m": 289.24, "radius_m": 50,
  "trail_id": "trail-taman-cilaki", "trail_title": "Museum Geologi & Taman Tematik Cilaki",
  "umkm_name": "Gerobak Es Kelapa Cibeunying", "promo_teaser": "Potongan Rp 2.000 es kelapa muda" }
```

Contoh satu trek dari `measured-trails` (tanpa filter ada 20 trek; `min_kcal=100&max_kcal=150` → 7):

```json
{ "trail_id": "trail-taman-cilaki", "title": "Museum Geologi & Taman Tematik Cilaki", "theme": "alam",
  "description": "Dari fosil dan batuan di Museum Geologi, menyusuri taman-taman rindang …",
  "city": "Bandung", "distance_km": 1.5, "est_duration_min": 40, "est_steps": 2000,
  "est_kcal": 100, "difficulty": "Mudah", "waypoints_count": 4 }
```

`trail_id` sama di kedua endpoint, jadi trek bisa dihubungkan dengan titik-titiknya di peta.

Catatan uji:
- Di luar Bandung (misalnya Jakarta) hasilnya `total_found: 0`, jadi app perlu tampilan kosong.
- Tanpa key → `403 MISSING_API_KEY`.
- Server NusaJalur kadang menjawab **`502`** (sekitar 1 dari 3 permintaan saat diuji), jadi backend perlu
  **coba ulang sekali**.

**Cocok vs tidak cocok dengan app sekarang** (`src/app/(tabs)/sekitar.tsx`, mode Wisata):

| Bagian app sekarang | Masalah | Revisi |
|---|---|---|
| "Trek wisata jalan kaki" (`TrailSection`, `useTrails` → `/api/trails` → NusaJalur `/trails` Bearer) | Selalu `503`: kita tidak punya akun, dan endpoint itu bukan untuk antarkelompok | Diisi dari **`measured-trails`** |
| `TrailCard` (jarak, durasi, kalori, langkah, tema, harga, kurator, tombol rute) | Jarak, durasi, kalori, langkah, dan tema ✅ **cocok**. Harga, kurator, dan koordinat awal tidak ada | Tetap dipakai; hapus harga, kurator, dan tombol rute; tambah badge kesulitan (`Mudah`/`Sedang`) |
| "Tempat di sekitar" (**Gym / Taman / Faskes** dari `src/data/places.ts`) | Data contoh, ditulis tangan | **Gym/Taman/Faskes dihapus.** Diganti titik wisata dari **`destinations-nearby`**; kategori mengikuti data NusaJalur (`taman`, `kuliner`, `heritage`, `sejarah`, `arsitektur`, …) |
| Tombol "Cari lebih jauh" (2 → 5 → 10 km) | Hanya menyaring data lokal | Kirim `radiusM` 1000 → 3000 → 5000 ke API |
| Penanda di peta + tombol rute | ✅ Sudah cocok: NusaJalur memberi `lat`/`lon` | Tap → layar rute ke titik itu |
| `PlaceCard` | Datanya dari `places.ts` | Kartu tempat wisata: nama, kategori, jarak darimu, deskripsi, "Bagian dari trek …", promo UMKM |

**Dikerjakan, backend** (`core-service`):
1. `.env`, `.env.example`, `docker-compose.yml`: ganti `SALMA_EMAIL` dan `SALMA_PASSWORD` dengan
   **`SALMA_API_KEY`**.
2. `infrastructure/trailProvider.ts`: hapus login dan token. Satu fungsi kecil memanggil NusaJalur dengan
   header `X-API-Key` dan coba ulang sekali kalau `502`. Fungsi itu dipakai untuk **dua** endpoint
   NusaJalur, dijalankan **bersamaan** (`Promise.all`):
   - `GET /public/destinations-nearby?lat=&lon=&radius_m=` → `places`:
     `{ id, name, category, description, lat, lng, distanceM, trailId, trailTitle, umkmName, promo }`
   - `GET /public/measured-trails?min_kcal=&max_kcal=` → `trails`:
     `{ id, name, theme, description, city, distanceM, durationMin, steps, caloriesKcal, difficulty }`

   Penerjemahan ke format kita dilakukan langsung, tanpa `pick(...)` menebak nama field (contoh
   respons asli ada di atas). Salah satu gagal → `503 TRAILS_UNAVAILABLE`, dengan log `[salma] …`.
3. Route kita: **tetap satu endpoint, `GET /api/trails`, tidak ada endpoint baru.** Query menjadi
   `lat`, `lng` (wajib), `radiusM`, `minKcal`, `maxKcal` (opsional), dan jawabannya
   `{ places: [...], trails: [...] }`. Query lama `theme`, `city`, `maxDurationMin` dihapus.
   `domain/trail.ts` menyesuaikan.
4. Perbarui `openapi.yaml`, `system.ts` (daftar endpoint), dan README bagian 6.

**Dikerjakan, frontend:**
1. `src/services/ApiService.ts`: tipe `Trail` dan `ApiService.trails()` disesuaikan dengan bentuk
   baru (`places`, `trails`, `radiusM`, `minKcal`, `maxKcal`).
2. `src/hooks/use-trails.ts`: kirim `origin`, `radiusM`, dan saring kalori. `places` sudah urut dari
   yang terdekat.
3. `src/app/(tabs)/sekitar.tsx` mode Wisata, urutan dari atas:
   - **"Rute wisata terukur"** (`TrailSection`, data `trails`): chip saring kalori **Semua /
     ≤ 100 kkal / 100–200 kkal / > 200 kkal** (dikirim sebagai `minKcal`/`maxKcal`). Tap trek →
     peta hanya menampilkan titik dengan `trailId` yang sama (tap lagi untuk kembali ke semua);
   - **"Lokasi wisata di sekitar"** (data `places`): hapus `searchPlaces(...)` lokal dan pilihan
     **Gym / Taman / Faskes**;
   - pilihan kategori **Semua** + kategori yang muncul di data NusaJalur;
   - peta berisi penanda titik NusaJalur, dan tap penanda/kartu membuka rute ke `lat`/`lng` titik itu
     (`CUSTOM_DESTINATION_ID`; tambahkan parameter `name` supaya judul rute memakai nama tempat,
     bukan "Titik akhir");
   - "Cari lebih jauh" menaikkan `radiusM`;
   - kosong → "Belum ada lokasi wisata di sekitarmu" (data NusaJalur hanya ada di Bandung);
   - gagal → pesan "Lokasi wisata belum bisa dimuat", dan mode Olahraga tetap jalan;
   - atribusi: "Data lokasi wisata dari NusaJalur".
4. `src/components/cards.tsx`: `TrailCard` disesuaikan (hapus harga, kurator, dan tombol rute;
   tambah kesulitan). `PlaceCard` diganti kartu tempat wisata (lihat tabel di atas).
5. `src/data/places.ts`: hapus `PlaceCategory` (Gym/Taman/Faskes), `PLACES`, `searchPlaces`,
   `findPlaceById`, dan `CATEGORY_ICONS` di `cards.tsx`. Cek dulu pemakaiannya di beranda, favorit,
   dan `route-service.ts` (rute ke tempat dari daftar). `USER_LOCATION`, `formatDistance`, dan
   `distanceBetweenM` tetap dipakai.
6. `README.md` (root), langkah demo nomor 6 masih menyebut **Faskes** dan **Gym**: ganti dengan
   contoh mode Wisata yang baru.

**Checkpoint:**
- `curl -H "X-API-Key: <kunci app>" "https://inggrisbng2.stei.site/api/trails?lat=-6.9036&lng=107.6265"`
  → `200` dengan sekitar 14 `places` dan 20 `trails`, dan log core-service berisi dua baris
  `[salma] … → 200`. Tambah `&minKcal=100&maxKcal=150` → 7 `trails`.
- App: Sekitar → Wisata di Bandung menampilkan penanda dan kartu lokasi NusaJalur; tap → rute ke tempat
  itu. Matikan internet atau isi kunci salah → pesan gagal muncul, dan mode Olahraga tetap jalan.

### 4.3 Gizi Intakely → ide makan ✅
API: `https://jensenhuang.stei.fun`. Yang dipakai **hanya** `GET /api/v1/ingredients?q=`
(`/api/v1/ingredients/compare` **tidak dipakai**). Header `X-API-Key` (partner key dari Intakely,
**hanya di `backend/.env`**), batas **10 request/detik** per key (dinaikkan Intakely dari 2).
Data gizi dari USDA, **per 100 g**, nama makanan dalam bahasa Inggris.

**Prinsip (versi sederhana, hanya yang wajib untuk syarat tugas):** app **tidak** memanggil Intakely
langsung. Core service kita meneruskan permintaannya:
- partner key hanya di server (`backend/.env`), tidak di app atau APK;
- semua kegagalan Intakely (server mati, timeout, 401, 429, 5xx) diubah menjadi
  `503 NUTRITION_UNAVAILABLE`, sehingga app tetap jalan;
- setiap pemanggilan dicatat di log (`[intakely] … → status (durasi)`) sebagai bukti integrasi.

**4.3a Backend ✅**
1. `backend/.env`, `.env.example`, `docker-compose.yml`: `INTAKELY_PARTNER_KEY`.
2. `config.ts`: `intakelyBaseUrl`, `intakelyKey` (boleh kosong, fitur gizi lalu 503).
3. `domain/errors.ts` + `interfaces/http/errors.ts`: kode `NUTRITION_UNAVAILABLE` (503).
4. `interfaces/http/routes/nutrition.ts`: `GET /api/nutrition?q=tempeh` memanggil
   `GET /api/v1/ingredients` milik Intakely lewat adapter `infrastructure/intakely.ts`, yang
   menerjemahkan jawabannya ke format kita (`{ source, items: [{ id, fdcId, name, per100g }] }`, nilai
   yang tidak ada → `null`). Adapter ini ditambahkan saat refactor backend 8 Des.
5. Daftarkan di `server.ts` dan daftar endpoint `system.ts` (dulu `app.ts` dan `root.ts`, digabung saat
   refactor).

Dites di lokal (29 Nov, server Intakely sedang mati, Cloudflare 530): `q=tempeh` → `503
NUTRITION_UNAVAILABLE`, `q` kosong → `400`, `/api/health` tetap `200`, log
`[intakely] GET /api/v1/ingredients q="tempeh" → 530 (322 ms)`.

**4.3b App ✅**
1. `src/data/usda-names.ts`: kamus kecil nama bahan → kata kunci USDA (Tempe → `tempeh`, Bayam →
   `spinach raw`, …). Bahan yang tidak ada di kamus dilewati.
2. `src/services/ApiService.ts`: `ApiService.nutrition(query)` → `GET /api/nutrition?q=` milik kita.
3. `src/hooks/use-ingredient-nutrition.ts`: ambil gizi tiap bahan **satu per satu** (dulu batas Intakely
   2 request/detik, sekarang 10). Gagal → status `unavailable`.

> Bagian app ini akan diubah oleh revisi **2.8 R5**: gizi dihitung per porsi menu (gram bahan) dan
> tampil di pop up Ide Makan; `usda-names.ts` digabung ke katalog menu.
4. `src/components/ingredient-nutrition.tsx` + layar resep: bagian "Gizi bahan (USDA) · per 100 g"
   berisi kalori, protein, lemak, karbo tiap bahan, plus atribusi sumber.

Dicek di browser: saat layanan gagal muncul "Data gizi USDA sedang tidak tersedia…" dan layar resep
tetap normal; dengan data contoh dari dokumen Intakely, baris Telur (143 kkal) dan Bayam (23 kkal)
tampil.

**Checkpoint:** setelah server Intakely hidup, `GET /api/nutrition?q=tempeh` mengembalikan
`source: "usda"` dan daftar `items` berisi gizi tempeh.
✅ **Lolos 8 Des:** dijalankan di laptop ke server Intakely asli dengan partner key, `q=tempeh` → `200`.
Bukti log dari STB menyusul di 4.4.

### 4.4 Layanan integrasi dan bukti ⏳
Alur gabungan: tempat (NusaJalur) → rute dan kalori (kita) → makanan (Intakely). Log setiap pemanggilan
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

### 5.3 Perapian backend 🔨
- ⏳ Dockerfile: `npm ci --omit=dev` di tahap akhir, supaya image lebih kecil (opsional).
- ✅ `priority()` di `config.ts` sudah diganti menjadi `env()` (refactor backend 8 Des).
- ✅ CORS di gateway: header `Access-Control-Allow-*` sudah ada di `gateway/nginx.conf`.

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
