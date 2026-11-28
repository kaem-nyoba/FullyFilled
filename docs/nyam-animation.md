# Animasi Nyam: state dan trigger

Spesifikasi ini menjadi kontrak antara kode aplikasi dan animasi maskot. Nyam adalah ulat oranye
yang menghadap ke kanan (nantinya bisa berubah menjadi kupu-kupu). Implementasinya ada di
`src/components/nyam/`; pose sumbernya dari set maskot di Figma.

## Pemakaian

```tsx
import { Nyam } from '@/components/nyam';

<Nyam mood="walk" width={200} />
<Nyam mood="cheer" width={236} celebrateKey={savedAt} />
```

Layar hanya bergantung pada `NyamProps` (`types.ts`): `mood`, `width`, `celebrateKey`, `testID`.
Tinggi mengikuti rasio kanvas 230 x 190.

`celebrateKey` memicu satu lompatan besar (1,4 detik) di atas mood yang sedang berjalan. Ia diputar
ulang setiap nilainya berubah.

## State dan pemakaiannya

| Mood        | Gerak utama                          | Dipakai di                                       |
| ----------- | ------------------------------------ | ------------------------------------------------ |
| `idle`      | Napas, kedip, antena                 | Bawaan                                           |
| `wave`      | Lengan melambai                      | Masuk, Beranda                                   |
| `happy`     | Pantulan kecil, kepala bergoyang     | Daftar, Resep, Notifikasi setelah dibaca         |
| `walk`      | Ruas merayap berurutan               | Rute siap                                        |
| `run`       | Merayap cepat                        | Rute memuat                                      |
| `jump`      | Lompat berulang                      | Cadangan                                         |
| `cheer`     | Lompat berulang dan konfeti          | Kenalan, popup target tersimpan                  |
| `sad`       | Kepala turun, air mata               | Sekitar kosong, rute gagal                       |
| `thinking`  | Kepala miring pelan                  | Ide makan saat target belum diisi                |
| `pointing`  | Lengan menunjuk                      | Cadangan                                         |
| `eating`    | Mengunyah daun                       | Beranda, Ide makan, Resep                        |
| `sleeping`  | Napas dalam, huruf Z naik            | Target                                           |
| `surprised` | Kaget sesaat                         | Notifikasi                                       |
| `love`      | Kepala bergoyang, hati melayang      | Favorit                                          |
| `searching` | Kaca pembesar bergerak               | Sekitar, hasil cari menu kosong, favorit kosong  |
| `workout`   | Angkat beban                         | Target                                           |
| `drinking`  | Minum sesekali                       | Beranda                                          |
| `cooking`   | Mengaduk, uap naik                   | Ide makan                                        |
| `confused`  | Kepala miring, tanda tanya           | Masuk saat error, resep tidak ditemukan          |
| `peek`      | Menunduk lalu muncul lagi            | Cadangan                                         |

## Cara kerja: rig di Reanimated

Nyam tidak menukar gambar. Vektornya dipecah menjadi bagian tubuh yang bergerak sendiri-sendiri
(seperti bone di Rive) dan dihitung per frame di UI thread. Tidak butuh file eksternal maupun
development build, jadi tetap jalan di Expo Go.

| File           | Isi                                                                          |
| -------------- | ---------------------------------------------------------------------------- |
| `poses.ts`     | Data tiap pose: posisi ruas, kepala, kaki, lengan, mata, mulut, properti     |
| `art.tsx`      | Lapisan SVG: bola badan, anggota gerak, wajah, bayangan, properti            |
| `motion.ts`    | Worklet murni: waktu, mood, dan progres celebrate menjadi gerak tiap bagian  |
| `nyam-rig.tsx` | Menyusun tulang (hierarki dan titik sendi) serta menjalankan jam animasi     |

- **Ganti mood**: pose baru masuk dengan efek membal singkat.
- **Follow-through**: antena, kepala, dan ruas ekor memakai fase yang sedikit tertinggal.
- **Hemat daya**: jam animasi berhenti saat layarnya tidak terlihat.
- **Reduce motion**: jam tidak dijalankan dan tidak ada celebrate; yang tampil pose statis.

## Mengubah animasi

- Kecepatan, ayunan, dan sudut: ubah angka di `motion.ts`.
- Sudut dalam derajat, positif searah jarum jam.
- Bentuk atau warna: `art.tsx` dan `poses.ts`.
- Mood baru: tambahkan di `types.ts` (termasuk label aksesibilitas), `poses.ts`, lalu cabangnya di
  `computeMotion`.

## Kalau nanti pindah ke Rive

Repo ini belum punya file `.riv`; rig di atas yang menjalankan animasinya. Untuk pindah ke Rive:

1. Buat `.riv` di editor Rive, dengan state machine yang punya input untuk mood dan satu trigger
   celebrate.
2. Pasang runtime Rive untuk React Native. Ia memakai modul native, jadi butuh development build
   (tidak jalan di Expo Go).
3. Ganti isi `index.ts` dengan renderer baru yang menerima `NyamProps` yang sama. Layar tidak perlu
   diubah.
