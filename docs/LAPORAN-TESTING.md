# Laporan Testing Aplikasi FullyFilled (PAWM)

Kelompok inggrisbng2. Peran B: Mobile Developer.

> Cara memakai dokumen ini: bagian 1 (unit test) hasilnya sudah nyata dan bisa dijalankan ulang dengan
> `npm test`. Bagian 2 dan 3 (uji fungsional dan integrasi) harus dijalankan **manual di HP/APK**, lalu kolom
> **Hasil nyata** dan **Status** diisi sesuai yang terjadi. Jangan isi sebelum benar-benar dicoba.
> Setelah selesai, ekspor dokumen ini menjadi `.pdf` untuk pengumpulan.

Lingkungan uji: isi (perangkat, versi Android, build: APK release / Expo Go, tanggal, URL API).

## 1. Unit test (Jest)

Dijalankan dengan `npm test`. Hasil terakhir: **6 suite, 46 test, semua lulus**.

| Berkas | Yang diuji | Jumlah test |
|---|---|---|
| `__tests__/validation.test.ts` | Validasi form masuk/daftar, parse berat, data tubuh (semua-atau-kosong), nama dari email | 14 |
| `__tests__/utils.test.ts` | Format angka, ringkasan target berat, perkiraan minggu, kunci tanggal | 5 |
| `__tests__/recommend.test.ts` | Saringan pantangan, pencarian menu, saringan "Cepat dimasak" | 5 |
| `__tests__/reducer.test.ts` | Reducer state global: hydrate, sign-in, sign-out (data akun terhapus), favorit, titik awal | 5 |
| `__tests__/cache.test.ts` | Cache cadangan di HP: simpan/baca, kedaluwarsa, data rusak, label umur data | 5 |
| `__tests__/ApiService.test.ts` | Header `X-API-Key` dan `Bearer`, pesan error server, retry, timeout, 401, POST tidak diulang | 12 |

Contoh kasus gagal yang diuji di `ApiService` (dengan `fetch` tiruan, tanpa server sungguhan):

| Skenario | Hasil yang diharapkan |
|---|---|
| Internet putus | `NETWORK_ERROR` setelah 1 kali coba ulang |
| Gangguan sementara lalu pulih | Retry otomatis berhasil |
| Server membalas 429 | Dicoba ulang sekali; bila tetap 429, pesan server diteruskan |
| Server membalas 400 | Pesan dan kode server diteruskan, tidak dicoba ulang |
| Cloudflare 530 (bukan JSON) | `SERVER_UNAVAILABLE` |
| Tidak ada jawaban 10 detik | `TIMEOUT`, tidak diulang |
| 401 saat sudah masuk | Handler "tidak berwenang" dipanggil (kembali ke login) |
| 401 saat login salah | Tidak memicu keluar otomatis; pesan server ditampilkan |
| Login terputus di tengah | POST yang mengubah data tidak dicoba ulang |

## 2. Uji fungsional (manual)

Isi **Hasil nyata** dan **Status** (Lulus / Gagal) setelah dicoba.

| No | Fitur | Skenario | Langkah | Hasil yang diharapkan | Hasil nyata | Status |
|---|---|---|---|---|---|---|
| F1 | Masuk | Login benar | Masuk dengan `demo@fullyfilled.app` / `Demo1234` | Masuk ke Beranda, token tersimpan | | |
| F2 | Masuk | Email kosong | Kosongkan email, ketuk Masuk | Pesan "Isi email dulu ya." | | |
| F3 | Masuk | Format email salah | Isi `nama@email` | Pesan format email | | |
| F4 | Masuk | Sandi < 8 karakter | Isi `abc123` | Pesan "Minimal 8 karakter. Sekarang baru 6." | | |
| F5 | Masuk | Sandi salah | Email benar, sandi salah | Pesan dari server "Email atau kata sandi salah." | | |
| F6 | Daftar | Konfirmasi beda | Isi konfirmasi berbeda | Pesan "Kata sandinya belum sama." | | |
| F7 | Daftar | Email sudah terdaftar | Daftar dengan email demo | Pesan dari server (409) | | |
| F8 | Sesi | Tutup dan buka lagi | Masuk, tutup app, buka | Langsung ke Beranda tanpa masuk ulang | | |
| F9 | Keluar | Logout | Target → Keluar dari akun → konfirmasi | Kembali ke layar Kenalan, data akun hilang | | |
| F10 | Target | Berat di luar rentang | Isi 20 kg | Tombol simpan nonaktif / pesan error | | |
| F11 | Target | Data tubuh sebagian | Isi tinggi saja | Pesan "Isi umur juga, atau kosongkan ketiganya." | | |
| F12 | Target | Simpan lalu buka ulang | Simpan target, tutup app, buka | Nilai target tetap ada | | |
| F13 | Ide Makan | Pantangan | Pilih pantangan Telur di Target | Menu bertelur tidak muncul | | |
| F14 | Ide Makan | Cari menu | Ketik "soto" | Hanya menu yang cocok tampil | | |
| F15 | Ide Makan | Popup gizi | Ketuk satu menu | Kalori, protein, lemak, karbo per porsi + tabel bahan | | |
| F16 | Favorit | Simpan menu | Resep → ikon hati | Menu muncul di Favorit; ketuk lagi menghapus | | |
| F17 | Sekitar | Mode Wisata | Sekitar → Wisata (di Bandung) | Peta, penanda, dan daftar lokasi wisata | | |
| F18 | Sekitar | Ubah radius | Pilih chip 3 km | Daftar dimuat ulang dengan radius baru | | |
| F19 | Sekitar | Titik awal | Ganti titik awal di peta | Jarak tempat berubah mengikuti titik baru | | |
| F20 | Rute | Estimasi | Ketuk satu tempat | Jarak, durasi, pace, kalori untuk 3 aktivitas | | |
| F21 | Rute | Pilih aktivitas | Ketuk "Lari pelan" | Angka utama berubah | | |
| F22 | Rute | Simpan rencana | Ketuk Simpan rencana | Pop up berhasil, muncul di Rencanamu | | |
| F23 | Rencana | Daftar rencana | Buka Rencanamu | Rencana tersimpan tampil, dipisah planned/completed | | |
| F24 | Navigasi | Tab dan stack | Pindah antar tab, buka Resep lalu kembali | Navigasi sesuai, tombol kembali berfungsi | | |

## 3. Uji integrasi API (manual, termasuk kasus gagal)

| No | Integrasi | Skenario | Langkah | Hasil yang diharapkan | Hasil nyata | Status |
|---|---|---|---|---|---|---|
| I1 | API sendiri | Health | `GET /api/health` dari browser | `status: ok`, `database: ok` | | |
| I2 | API sendiri | Estimasi rute | Layar Rute dengan internet normal | Angka berasal dari `/walk-plans/estimate`, bukan data statis | | |
| I3 | API sendiri | Elevasi | Layar Rute | Badge trek landai/berbukit muncul | | |
| I4 | NusaJalur | Data nyata | Sekitar → Wisata di Bandung | Lokasi dan trek dari NusaJalur tampil, tap tempat membuka rute | | |
| I5 | NusaJalur | Di luar Bandung | Atur titik awal di luar Bandung | Keadaan kosong "Belum ada wisata di dekatmu" | | |
| I6 | NusaJalur | API mati, belum ada cache | Mode pesawat lalu buka Wisata pada titik baru | Pesan "Data wisata belum bisa dimuat" + tombol Coba lagi; mode Olahraga tetap jalan; tidak crash | | |
| I7 | NusaJalur | API mati, ada cache | Buka Wisata (berhasil), mode pesawat, muat ulang | Data tersimpan tampil dengan label "data tersimpan (… lalu)" + tombol Muat ulang | | |
| I8 | Intakely | Data nyata | Ide Makan → ketuk Tempe bacem | Total kalori sekitar 238 kkal, tabel per bahan | | |
| I9 | Intakely | API mati, belum ada cache | Mode pesawat, buka menu yang belum pernah dibuka | Pesan "Data gizi sedang tidak tersedia" + tombol Coba lagi; daftar menu tetap tampil | | |
| I10 | Intakely | Coba lagi | Nyalakan internet, ketuk Coba lagi | Gizi muncul | | |
| I11 | Intakely | API mati, ada cache | Buka menu (berhasil), mode pesawat, buka lagi menu lain yang pernah dibuka | Gizi tetap tampil dari cadangan | | |
| I12 | Auth | Token kedaluwarsa | (Uji dengan token ubahan) | Kembali ke layar masuk | | |
| I13 | Rate limit | 429 | Muat ulang berulang sangat cepat | Pesan "Terlalu banyak permintaan…", tidak crash | | |
| I14 | Server mati | Seluruh backend down | Mode pesawat, buka Rute | Pesan gagal + tombol Coba lagi | | |

## 4. Bug yang ditemukan dan diperbaiki

| No | Bug | Dampak | Perbaikan |
|---|---|---|---|
| B1 | Popup gizi di Ide Makan dan layar Resep tidak punya tombol coba lagi saat API gizi gagal | Pengguna harus menutup dan membuka ulang menu | Tombol "Coba lagi" ditambahkan; hook gizi menerima `reloadKey` |
| B2 | Gizi dan data wisata tidak tersedia sama sekali saat server mati, walau pernah dimuat | Layar kosong saat koneksi lemah | Cache cadangan di HP (`src/services/cache.ts`) dipakai bila API gagal |
| B3 | Tidak ada coba ulang otomatis untuk gangguan sementara | Satu gangguan singkat langsung menampilkan error | Retry otomatis satu kali (internet putus, 429, 502/503/504) di `ApiService` |
| B4 | README aplikasi menyebut login tiruan, fitur Faskes/Gym, dan CORS yang sudah tidak relevan | Dokumentasi menyesatkan | README ditulis ulang |

Tambahkan bug lain yang ditemukan saat uji manual di sini.

## 5. Ringkasan

- Unit test: 46 test lulus.
- Uji fungsional: ___ dari 24 lulus.
- Uji integrasi: ___ dari 14 lulus.
- Catatan dan keterbatasan: isi setelah uji (mis. NusaJalur kadang membalas 502; cache baru ada setelah data pernah dimuat).
