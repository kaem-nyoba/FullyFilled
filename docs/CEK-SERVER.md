# Panduan cek server FullyFilled

Kumpulan perintah siap salin untuk mengecek API, STB (Armbian), Docker, log, PocketBase, Cloudflare
Tunnel, dan aaPanel.

> **Kata sandi dan API key sengaja tidak ditulis di file ini**, karena file ini ada di repo GitHub.
> Setiap tempat yang butuh rahasia diberi tanda `<...>` dan keterangan di mana mencarinya.
> Simpan kata sandimu di password manager atau catatan pribadi, jangan di repo.

Tanda blok perintah:
- `powershell` → jalankan di **laptop** (PowerShell, dari folder repo `FullyFilled`).
- `bash` → jalankan **di dalam SSH ke STB**.

---

## 0. Data yang dipakai

| Nama | Nilai | Keterangan |
|---|---|---|
| Base URL API | `https://inggrisbng2.stei.site/api` | Publik, lewat Cloudflare Tunnel |
| Folder backend di STB | `/opt/FullyFilled/backend` | Tempat `docker-compose.yml` dan `.env` |
| Nama project Docker | `fullyfilled` | Kontainer: `core-service`, `pocketbase`, `gateway` |
| Gateway (Nginx) di STB | `127.0.0.1:80` | Yang dituju cloudflared |
| Admin PocketBase di STB | `127.0.0.1:8093` | Hanya bisa dibuka lewat SSH tunnel (bagian 6) |
| aaPanel di STB | port `1122` (HTTPS) | Juga terbuka di `https://inggrisbng2.stei.site/` (semua path selain `/api`) |
| IP STB | **berubah-ubah**, cari dulu (bagian 2) | Pernah `172.20.10.2` (hotspot iPhone) dan `192.168.137.186` (kabel + ICS) |
| User SSH STB | `<USER_STB>` | Isi sendiri |
| Sandi SSH STB | — | Simpan di catatan pribadi |
| API key aplikasi | di `.env.local` laptop (`EXPO_PUBLIC_FULLYFILLED_API_KEY`) | Bagian 1 membacanya otomatis tanpa menampilkannya |
| Login admin PocketBase | `PB_ADMIN_EMAIL` dan `PB_ADMIN_PASSWORD` di `.env` STB | Lihat bagian 6 |

---

## 1. Cek cepat dari laptop (tanpa SSH)

Jalankan dari folder repo. Langkah pertama memasukkan API key ke variabel tanpa mencetaknya di layar.

```powershell
$env:FF_KEY = ((Select-String -Path .env.local -Pattern 'EXPO_PUBLIC_FULLYFILLED_API_KEY=').Line -split '=',2)[1].Trim(); $env:FF = "https://inggrisbng2.stei.site/api"; if ($env:FF_KEY) { "API key terbaca" } else { "API key KOSONG, cek .env.local" }
```

**Health (server + database):**
```powershell
curl.exe -s -w "`nHTTP %{http_code} · %{time_total}s`n" "$env:FF/health"
```

**Estimasi rute (core-service + OSRM):**
```powershell
Invoke-RestMethod -Method Post -Uri "$env:FF/walk-plans/estimate" -Headers @{ "X-API-Key" = $env:FF_KEY } -ContentType "application/json" -Body '{"origin":{"lat":-6.9025,"lng":107.6187},"destination":{"lat":-6.8990,"lng":107.6130},"weightKg":65}' | ForEach-Object { "jarak: $($_.distanceM) m"; $_.activities | Format-Table }
```

**Trek (Open-Meteo):**
```powershell
(Invoke-RestMethod -Method Post -Uri "$env:FF/walk-plans/terrain" -Headers @{ "X-API-Key" = $env:FF_KEY } -ContentType "application/json" -Body '{"origin":{"lat":-6.9025,"lng":107.6187},"destination":{"lat":-6.8990,"lng":107.6130}}').terrain
```

**Integrasi NusaJalur (`/trails`):**
```powershell
$t = Invoke-RestMethod -Uri "$env:FF/trails?lat=-6.9025&lng=107.6187&radiusM=3000" -Headers @{ "X-API-Key" = $env:FF_KEY }; "tempat: $($t.places.Count) · trek: $($t.trails.Count)"
```

**Integrasi Intakely (`/nutrition`):**
```powershell
$n = Invoke-RestMethod -Uri "$env:FF/nutrition?q=tempeh" -Headers @{ "X-API-Key" = $env:FF_KEY }; "source: $($n.source) · item: $($n.items.Count)"; $n.items[0].per100g
```

**Tes rate limit Nginx** (50 request sekaligus; sebagian harus `429`):
```powershell
curl.exe -s -o NUL -w "%{http_code}
" --parallel --parallel-max 50 "$env:FF/health?n=[1-50]" | Group-Object | Select-Object Name, Count
```

| Hasil | Arti | Perbaikan |
|---|---|---|
| `200` dan `"database":"ok"` | Semua jalan | — |
| `"database":"down"` | core-service hidup, PocketBase mati | Bagian 4: `docker compose ps`, restart `pocketbase` |
| `401 UNAUTHORIZED` | API key salah atau kosong | Cek `.env.local`; kunci harus terdaftar di `API_KEYS` di `.env` STB |
| `503 TRAILS_UNAVAILABLE` | `SALMA_API_KEY` kosong di STB, atau server NusaJalur mati | Bagian 6.2 (cek `.env`), bagian 5 (log `[salma]`) |
| `503 NUTRITION_UNAVAILABLE` | Partner key Intakely kosong, atau server Intakely mati | Bagian 6.2, bagian 5 (log `[intakely]`) |
| `503 ROUTING_UNAVAILABLE` / `ELEVATION_UNAVAILABLE` | OSRM atau Open-Meteo tidak terjangkau dari STB | Bagian 3: cek internet dan DNS STB |
| `error code: 1033`, `530` | Cloudflare tidak bisa menghubungi tunnel | Bagian 7 |
| `502 Bad Gateway` (HTML Cloudflare) | Tunnel hidup, tapi gateway di STB mati | Bagian 4: `docker compose ps` |
| Tidak ada jawaban / timeout | Internet laptop, atau STB mati total | Bagian 2 |

---

## 2. Cari STB dan masuk SSH

IP STB sering berubah. Cari dulu di jaringan laptop saat ini.

**Lihat jaringan laptop:**
```powershell
Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } | Select-Object InterfaceAlias, IPAddress, PrefixLength
```

**Pindai port 22 di subnet itu** (ganti `172.20.10` dengan 3 angka depan IP laptopmu; contoh: `192.168.137` kalau lewat kabel + ICS):
```powershell
$net = "172.20.10"; 1..254 | ForEach-Object { $ip = "$net.$_"; $c = New-Object Net.Sockets.TcpClient; if ($c.ConnectAsync($ip, 22).Wait(150) -and $c.Connected) { "SSH terbuka: $ip" }; $c.Close() }
```

**Masuk SSH** (ganti user dan IP):
```powershell
ssh <USER_STB>@<IP_STB>
```

| Hasil | Arti | Perbaikan |
|---|---|---|
| Tidak ada `SSH terbuka` | STB beda jaringan, mati, atau belum dapat IP | Pastikan STB dan laptop di Wi-Fi/hotspot yang sama. Kalau lewat kabel: buka `ncpa.cpl` → Wi-Fi → Properties → Sharing → centang berbagi |
| Banyak IP terbuka | Ada perangkat lain dengan SSH | Coba `ssh` satu per satu; banner STB: OpenSSH di Armbian |
| `REMOTE HOST IDENTIFICATION HAS CHANGED` | IP yang sama dulu dipakai perangkat lain | `ssh-keygen -R <IP_STB>` lalu ssh lagi |
| `Permission denied` | User atau sandi salah | Cek catatan pribadimu |

---

## 3. Sistem STB (Armbian)

Semua perintah di bagian ini dijalankan **di dalam SSH**.

**Ringkasan kesehatan** (versi OS, umur nyala, RAM, disk, suhu):
```bash
uname -a; uptime; free -h; df -h /; cat /sys/class/thermal/thermal_zone0/temp 2>/dev/null | awk '{print "Suhu CPU:", $1/1000, "°C"}'
```

**Jaringan dan internet:**
```bash
ip -br a; ip route | head -3; ping -c 3 1.1.1.1; getent hosts routing.openstreetmap.de api.open-meteo.com matchabaobei.stei.fun jensenhuang.stei.fun
```

**DNS Docker** (harus cocok dengan jaringan saat ini):
```bash
cat /etc/docker/daemon.json 2>/dev/null; cat /etc/resolv.conf
```

**Siapa yang memakai port penting** (80 harus `docker-proxy`, bukan nginx sistem):
```bash
sudo ss -tlnp | grep -E ':(80|1122|8093) '
```

**Folder yang paling memakan disk:**
```bash
sudo du -xh / --max-depth=2 2>/dev/null | sort -rh | head -15
```

| Hasil | Arti | Perbaikan |
|---|---|---|
| `df -h /` di atas 90% | Disk STB (≈5,7 GB) hampir penuh | Bagian 4: `docker system df`, hapus image lama |
| `ping 1.1.1.1` gagal | STB tidak dapat internet | Cek hotspot/ICS di laptop |
| `ping` jalan tapi `getent hosts` kosong | DNS bermasalah | Sesuaikan `dns` di `/etc/docker/daemon.json` dengan gateway jaringan sekarang, lalu `sudo systemctl restart docker` |
| Port 80 dipakai `nginx` (bukan `docker-proxy`) | Nginx sistem/aaPanel merebut port 80 | `sudo systemctl stop nginx && sudo systemctl disable nginx`, lalu `docker compose up -d` |
| Suhu di atas 80 °C | STB kepanasan | Beri ventilasi, kurangi beban |

---

## 4. Docker

Masuk ke folder backend dulu:
```bash
cd /opt/FullyFilled/backend
```

**Status kontainer:**
```bash
docker compose ps
```

**Pemakaian RAM/CPU per kontainer** (sekali tampil):
```bash
docker stats --no-stream
```

**Log terakhir semua kontainer:**
```bash
docker compose logs --tail 50
```

**Ikuti log core-service secara langsung** (berhenti: `Ctrl+C`):
```bash
docker compose logs -f --tail 20 core-service
```

**Restart satu kontainer:**
```bash
docker compose restart core-service
```

**Deploy versi terbaru dari GitHub:**
```bash
cd /opt/FullyFilled && git status --short && git pull && cd backend && docker compose up -d --build && docker compose ps
```

**Cek dari dalam STB** (melewati Cloudflare, langsung ke gateway):
```bash
curl -s -w "\nHTTP %{http_code}\n" http://127.0.0.1/api/health
```

**Pemakaian disk oleh Docker, lalu bersihkan image yang tidak dipakai:**
```bash
docker system df
```
```bash
docker image prune -f
```
> Jangan menjalankan `docker volume prune` atau `docker compose down -v`: data PocketBase (volume
> `pb-data`) ikut terhapus.

| Hasil | Arti | Perbaikan |
|---|---|---|
| Kontainer `Restarting` atau `Exited` | Crash saat start | `docker compose logs --tail 80 <nama>` untuk lihat penyebabnya |
| Log core-service: `login superuser gagal` | `PB_ADMIN_EMAIL`/`PB_ADMIN_PASSWORD` di `.env` tidak cocok dengan PocketBase | Bagian 6.3 |
| `git pull` menolak karena ada perubahan lokal | Ada file yang diubah langsung di STB | `git status` dulu, jangan asal `git reset --hard` |
| Build gagal `no space left on device` | Disk penuh | `docker image prune -f`, cek bagian 3 |

---

## 5. Log bukti integrasi (untuk laporan)

Setiap pemanggilan ke NusaJalur dan Intakely dicatat core-service **tanpa kunci**.

**10 baris terakhir integrasi:**
```bash
cd /opt/FullyFilled/backend && docker compose logs --no-log-prefix core-service | grep -E "\[salma\]|\[intakely\]" | tail -n 10
```

**Simpan semua log integrasi ke file:**
```bash
cd /opt/FullyFilled/backend && docker compose logs --no-log-prefix -t core-service | grep -E "\[salma\]|\[intakely\]" > ~/bukti-integrasi-$(date +%F).log && wc -l ~/bukti-integrasi-$(date +%F).log
```

**Salin file itu ke laptop** (jalankan di laptop, ganti user/IP/tanggal):
```powershell
scp <USER_STB>@<IP_STB>:~/bukti-integrasi-<YYYY-MM-DD>.log .\
```

Contoh baris yang benar:
```
[salma] GET /public/destinations-nearby?lat=-6.9025&lon=107.6187&radius_m=3000 → 200 (412 ms)
[intakely] GET /api/v1/ingredients q="tempeh" → 200 (380 ms)
```
Kalau log kosong, picu dulu dengan perintah `/trails` dan `/nutrition` di bagian 1, lalu ulangi.

---

## 6. PocketBase

### 6.1 Buka admin UI dari laptop (lewat SSH tunnel)

Admin UI hanya terbuka di `127.0.0.1` STB, jadi diteruskan lewat SSH. Biarkan jendela ini terbuka
selama memakai admin UI:
```powershell
ssh -N -L 8093:127.0.0.1:8093 <USER_STB>@<IP_STB>
```
Lalu buka di browser laptop: `http://127.0.0.1:8093/_/`

Login memakai `PB_ADMIN_EMAIL` dan `PB_ADMIN_PASSWORD` dari `.env` STB (lihat 6.2). Koleksi yang
dicek: `users`, `profiles`, `walk_plans`.

### 6.2 Cek isi `.env` di STB tanpa membocorkan nilainya

Tampilkan nama variabel saja, beserta status terisi atau kosong:
```bash
cd /opt/FullyFilled/backend && while IFS='=' read -r k v; do case "$k" in ''|\#*) continue;; esac; [ -n "$v" ] && echo "$k: terisi" || echo "$k: KOSONG"; done < .env
```

Lihat email admin PocketBase (sandinya tidak ikut tampil):
```bash
cd /opt/FullyFilled/backend && grep '^PB_ADMIN_EMAIL=' .env
```

Kalau memang perlu melihat sandi admin untuk login, buka `.env` dengan `nano .env` di STB, lalu tutup
dengan `Ctrl+X`. Jangan menempelkannya di chat atau di repo.

Setelah mengubah `.env`, terapkan dengan:
```bash
cd /opt/FullyFilled/backend && docker compose up -d
```

### 6.3 Reset sandi superuser PocketBase

Kalau login admin gagal, atau log core-service berisi `login superuser gagal`. Setelah itu, samakan
nilainya di `.env`, lalu jalankan `docker compose up -d`:
```bash
cd /opt/FullyFilled/backend && docker compose exec pocketbase /pb/pocketbase superuser upsert <EMAIL_ADMIN> '<SANDI_BARU>' --dir=/pb/pb_data
```

### 6.4 Backup database

```bash
cd /opt/FullyFilled/backend && mkdir -p backup && docker compose cp pocketbase:/pb/pb_data ./backup/pb_data-$(date +%F) && du -sh backup/*
```

---

## 7. Cloudflare Tunnel

`cloudflared` terpasang sebagai service sistem di STB, bukan kontainer.

**Status service:**
```bash
systemctl status cloudflared --no-pager
```

**Log 50 baris terakhir:**
```bash
sudo journalctl -u cloudflared -n 50 --no-pager
```

**Pastikan memakai HTTP/2** (perbaikan putus-putus via QUIC); harus muncul `TUNNEL_TRANSPORT_PROTOCOL=http2`:
```bash
systemctl cat cloudflared | grep -i protocol
```

**Restart tunnel:**
```bash
sudo systemctl restart cloudflared && sleep 5 && systemctl is-active cloudflared
```

Dashboard: [one.dash.cloudflare.com](https://one.dash.cloudflare.com) → Networks → Tunnels. Akun
ini milik asisten kelas: **hanya lihat atau ubah tunnel dan hostname milik kelompok sendiri**.

Aturan routing hostname `inggrisbng2.stei.site`:

| Urutan | Path | Tujuan di STB |
|---|---|---|
| 1 | `^/api(/.*)?$` | `http://localhost:80` (gateway Docker kita) |
| 2 | selain itu | `https://localhost:1122` (aaPanel) |

| Gejala | Arti | Perbaikan |
|---|---|---|
| `error code: 1033` | Tunnel tidak terhubung ke Cloudflare | `systemctl status cloudflared`; kalau aktif tapi log berisi `timeout`/`datagram`, cek protokol http2 lalu restart |
| `530` | Origin tidak terjangkau dari tunnel | Cek internet STB (bagian 3) |
| `502` | Tunnel hidup, gateway Docker mati | `docker compose ps`, `curl http://127.0.0.1/api/health` di STB |
| Log: `Unauthorized` / `token` | Token tunnel dicabut atau diganti | Minta token baru ke asisten, lalu `sudo cloudflared service install <TOKEN_BARU>` |

---

## 8. aaPanel

aaPanel adalah panel web bawaan STB (dari praktikum). FullyFilled tidak bergantung padanya, tapi
panelnya terbuka di internet lewat aturan tunnel nomor 2.

**Buka dari luar:** `https://inggrisbng2.stei.site/` (path apa pun selain `/api`)
**Buka dari jaringan yang sama:** `https://<IP_STB>:1122/` (abaikan peringatan sertifikat)

**Lihat alamat, path masuk, dan username panel** (di SSH STB):
```bash
sudo bt default
```

**Menu pengelolaan** (ganti sandi, ganti username, restart panel). Pilih nomor sesuai menu yang tampil:
```bash
sudo bt
```

**Status dan restart panel:**
```bash
sudo bt status
```
```bash
sudo bt restart
```

> Jangan menyalakan Nginx/Apache dari aaPanel di port 80: port itu dipakai gateway Docker
> FullyFilled. Kalau tidak sengaja menyala, lihat tabel di bagian 3.

---

## 9. Urutan cek kalau API mati

1. **Laptop:** `curl.exe -s "$env:FF/health"` (bagian 1). Kalau `200`, masalahnya di fitur tertentu, bukan server.
2. **Jawaban `1033`/`530`/timeout:** cari STB dan masuk SSH (bagian 2).
3. **Di STB:** `curl http://127.0.0.1/api/health`.
   - `200` → masalah di tunnel: lanjut ke bagian 7.
   - Gagal → masalah di Docker: lanjut ke bagian 4 (`docker compose ps`, `logs`).
4. **Fitur luar gagal** (rute, trek, NusaJalur, Intakely): cek internet dan DNS STB (bagian 3), lalu log integrasi (bagian 5).

---

## 10. Checklist sebelum rekaman video

- [ ] `health` → `200`, `database: ok`
- [ ] `estimate` dan `terrain` → ada angka
- [ ] `/trails` → jumlah tempat dan trek lebih dari 0 (`SALMA_API_KEY` terisi di STB)
- [ ] `/nutrition?q=tempeh` → `source: usda`, ada item
- [ ] Log `[salma]` dan `[intakely]` ada di bagian 5, disimpan ke file
- [ ] `docker compose ps` → 3 kontainer `running`
- [ ] Disk STB di bawah 90% (`df -h /`)
- [ ] Akun demo di app sudah mengisi berat badan
