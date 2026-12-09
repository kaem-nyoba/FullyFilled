# FullyFilled

Aplikasi mobile yang membantu kamu mencapai target berat badan dengan cara yang santai: atur target,
dapat ide makan beserta gizinya, lalu rencanakan jalan atau lari ke tempat wisata di sekitar. Ditemani
maskot ulat oranye bernama **Nyam**.

Tugas Besar II3140 Pengembangan Aplikasi Web & Mobile × II3160 Teknologi Sistem Terintegrasi.
Tema: **Health & Wellbeing**. Kelompok **inggrisbng2**.

Dibangun dengan Expo (React Native), Expo Router, dan TypeScript. Desain ada di Figma
(halaman `FullyFilled`).

## Kebutuhan pengguna

Pengguna sasaran: orang dewasa yang ingin menurunkan atau menjaga berat badan secara pelan-pelan,
tanpa aplikasi diet yang rumit.

| Kebutuhan | Fitur di aplikasi | Layar |
|---|---|---|
| Menetapkan target yang realistis | Berat sekarang, target, data tubuh opsional, pantangan makan | Target |
| Tahu makan apa yang pas | Katalog menu dengan gizi per porsi (USDA, lewat API kelompok Dani) | Ide Makan, Resep |
| Tahu tempat jalan yang dekat dan aman | Lokasi wisata jalan kaki + rute wisata terukur (API kelompok Salma) | Sekitar → Wisata |
| Tahu jarak, durasi, dan kalori terbakar | Rute, pace, dan kalori jalan/lari dari microservice sendiri | Rute |
| Menyimpan rencana dan melihat progres | Rencana tersimpan di akun, progres harian | Rencanamu, Beranda |
| Tetap bisa dipakai saat koneksi lemah | Timeout, coba ulang otomatis, tombol "Coba lagi", data cadangan di HP | Semua layar yang memakai API |

## Memulai

Prasyarat:

- Node.js 20 LTS atau lebih baru (dikembangkan dengan Node 24) dan npm.
- **Expo Go** versi terbaru di HP (Android/iOS), atau emulator Android, atau browser.
- API key core service (header `X-API-Key`). Tanpa kunci, aplikasi tetap terbuka, tetapi layar yang
  memanggil server menampilkan pesan gagal. Kunci diberikan kelompok inggrisbng2 (lewat Edunex/API Registry);
  tidak ditulis di repositori ini.

```bash
npm install
# buat file .env.local berisi API key core service:
#   EXPO_PUBLIC_FULLYFILLED_API_KEY=<kunci>
# opsional, untuk menguji backend lokal:
#   EXPO_PUBLIC_API_BASE_URL=http://localhost/api
npx expo start -c  # lalu scan QR dengan Expo Go, atau tekan a / i / w
```

Base URL bawaan: `https://inggrisbng2.stei.site/api` (https, lewat Cloudflare Tunnel ke STB).

### Akun demo

`demo@fullyfilled.app` / `Demo1234`. Di layar **Masuk** ada tombol **Pakai akun demo** yang mengisi form.
Akun ini sungguhan di server (JWT), bukan tiruan.

### Cara mencoba

1. Di layar **Kenalan**, ketuk **Aku sudah punya akun**, lalu **Masuk** dengan akun demo.
2. Buka tab **Target**, isi berat sekarang dan target (coba isi salah, pesan error muncul), lalu **Simpan target**.
3. Buka tab **Ide makan**, ketuk satu menu: pop up menampilkan kalori, protein, lemak, dan karbo per porsi
   (dihitung dari API gizi kelompok Dani). **Lihat resep lengkap** membuka layar Resep.
4. Buka tab **Sekitar** → **Wisata**: peta dan daftar lokasi wisata jalan kaki di Bandung dari API kelompok
   Salma, plus rute wisata terukur. Ubah jarak pencarian lewat chip km.
5. Ketuk satu tempat → **layar Rute** menampilkan jarak, durasi, pace, dan kalori untuk jalan santai,
   lari pelan, dan lari sedang (`POST /walk-plans/estimate`), serta badge trek landai/berbukit.
6. Simpan rencana, lalu lihat di halaman **Rencanamu**.
7. **Uji ketahanan:** nyalakan mode pesawat, lalu buka Sekitar → Wisata atau popup menu di Ide Makan.
   Aplikasi menampilkan pesan dan tombol **Coba lagi** (atau data tersimpan bila pernah dibuka), tidak crash.

## Layar dan navigasi

- **Sebelum masuk** (stack): Kenalan, Masuk, Daftar.
- **Tab** (menu melayang): Beranda, Ide makan, Sekitar, Target.
- **Halaman turunan** (stack): Rencanamu, Favorit, Resep, Rute.
- **Form dengan validasi**: Masuk, Daftar, dan Target (pesan galat per field).
- **Login**: JWT dari server, token tersimpan di perangkat (AsyncStorage), **Keluar dari akun** di tab Target.
  Token kedaluwarsa (401) otomatis mengembalikan ke layar masuk.
- **State**: Context + reducer (`src/state`), disimpan ke AsyncStorage.

## Backend dan API

Repositori ini monorepo. Backend (core service) ada di folder [`backend/`](backend/README.md) dan
berjalan di `https://inggrisbng2.stei.site/api`. Dokumentasi endpoint:
[`/api/docs`](https://inggrisbng2.stei.site/api/docs). Kontrak OpenAPI: [`backend/openapi.yaml`](backend/openapi.yaml).

Semua panggilan API dari aplikasi lewat [`src/services/ApiService.ts`](src/services/ApiService.ts)
(padanan `ApiService.js` di tugas; proyek memakai TypeScript):

| Fungsi | Endpoint | Sumber data | Dipakai di |
|---|---|---|---|
| `health()` | `GET /health` | Sendiri | Cek koneksi |
| `register()`, `login()`, `me()`, `updateProfile()` | `/auth/*`, `/me`, `/me/profile` | Sendiri | Masuk, Daftar, Target |
| `estimateWalk()` | `POST /walk-plans/estimate` | Sendiri (rute dari OSRM) | Rute |
| `terrain()` | `POST /walk-plans/terrain` | Sendiri (elevasi Open-Meteo) | Rute (badge trek) |
| `createWalkPlan()`, `listWalkPlans()`, `completeWalkPlan()` | `/walk-plans` | Sendiri | Rute, Rencanamu |
| `progressToday()` | `GET /progress/today` | Sendiri | Beranda |
| `trails()` | `GET /trails` | **Kelompok Salma** (NusaJalur) lewat backend | Sekitar → Wisata |
| `nutrition()` | `GET /nutrition?q=` | **Kelompok Dani** (Intakely, USDA) lewat backend | Ide Makan, Resep |

API kelompok Salma dan Dani dipanggil lewat backend kita, bukan langsung dari aplikasi, supaya kunci
partner hanya ada di server dan tidak ikut ter-bundle di APK. Aplikasi hanya membawa API key aplikasi
(`EXPO_PUBLIC_FULLYFILLED_API_KEY`) yang bisa dicabut per kelompok.

### Ketahanan (API lambat atau mati)

`ApiService` mengubah semua kegagalan menjadi pesan yang aman ditampilkan, sehingga aplikasi tidak crash:

| Situasi | Perilaku |
|---|---|
| Server lambat | Timeout 10 detik → pesan "Server terlalu lama merespons" + tombol Coba lagi |
| Internet putus, 429, 502/503/504 | Dicoba ulang otomatis **satu kali** (hanya request yang tidak mengubah data) |
| 401 saat sudah masuk | Sesi berakhir → kembali ke layar masuk |
| Server/API kelompok lain mati | Pesan jelas; fitur lain tetap jalan (mode Olahraga tetap bisa dipakai) |
| Pernah berhasil dimuat sebelumnya | Data wisata dan gizi cadangan di HP ditampilkan dengan label "data tersimpan" |
| Data kosong | Keadaan kosong dengan Nyam, mis. "Belum ada wisata di dekatmu" |

## Testing

```bash
npm test          # Jest: 46 test (validasi form, util, reducer, cache, ApiService dengan fetch tiruan)
npm run typecheck # TypeScript
```

Test ada di folder [`__tests__/`](__tests__). `ApiService` diuji dengan `fetch` tiruan (header, pesan error,
retry, timeout, 401). Tabel uji fungsional dan uji integrasi ada di
[`docs/LAPORAN-TESTING.md`](docs/LAPORAN-TESTING.md).

## Skrip

- `npm start`: jalankan server pengembangan
- `npm run web`: buka di browser
- `npm run android` / `npm run ios`: buka di emulator
- `npm test`: jalankan test Jest
- `npm run typecheck`: periksa tipe

## Struktur

```
src/
  app/            Rute Expo Router (satu file = satu layar)
  components/     Komponen UI dan Nyam
  constants/      Design token (warna, font, spacing)
  data/           Data statis: katalog menu, pilihan form
  hooks/          Hook (rute, wisata, gizi, lokasi, rencana)
  services/       ApiService, cache cadangan, rute
  state/          State global (Context + reducer) dan penyimpanan lokal
  utils/          Fungsi murni yang mudah diuji
__tests__/        Unit test Jest
backend/          Core service (Express + PocketBase + Nginx)
assets/           Ikon, splash, foto menu
docs/             Dokumentasi, termasuk spesifikasi animasi Nyam dan laporan testing
```

## Animasi Nyam

State dan trigger animasi maskot ada di [docs/nyam-animation.md](docs/nyam-animation.md). Nyam
dianimasikan sebagai rig bagian tubuh dengan `react-native-svg` dan Reanimated, tanpa file animasi
eksternal, sehingga tetap jalan di Expo Go.

## Data dan atribusi

- Peta: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
- Gizi: USDA FoodData Central, lewat API Intakely (kelompok Dani).
- Lokasi wisata dan rute wisata: NusaJalur (kelompok Salma).
- Foto menu: lihat [assets/images/menu/SOURCES.md](assets/images/menu/SOURCES.md).

Efek liquid glass asli hanya muncul di iOS yang mendukungnya. Di perangkat lain dan di web dipakai
efek blur atau kaca buram biasa.
