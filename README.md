# Kompilasi — Multi-Project Portfolio Infra Hub

Infra Hub untuk menggabungkan banyak project portofolio dengan berbagai tech stack (React/Vite, Next.js, Node.js, Python, PHP/Laravel, dll.) agar tampil sebagai **satu ekosistem hosting** di bawah satu domain utama (`portfolio.com`) dan subdomain otomatis (`project1.portfolio.com`, `project2.portfolio.com`, dst.) pada VM Linux + Cloudflare Tunnel.

## Arsitektur

```text
Internet (HTTPS)
   │
   ▼
Cloudflare Edge (SSL/TLS + DNS: portfolio.com & *.portfolio.com)
   │  (Encrypted Tunnel)
   ▼
kompilasi_cloudflared  ──(proxy_net)──▶  kompilasi_traefik (:80)
                                              │
          ┌───────────────────────────────────┼───────────────────────────────────┐
          ▼                                   ▼                                   ▼
   portfolio.com                       project1.portfolio.com              *.portfolio.com
 (kompilasi_portal)                     (container project 1)           (kompilasi_fallback 404)
                                              │
                                          (db_net - internal only)
                                              ▼
                       kompilasi_postgres / kompilasi_mariadb / kompilasi_redis
```

### Fitur Utama
- **Auto-Discovery Routing (Traefik):** Tambah project baru cukup dengan `docker compose up -d` di repo masing-masing project beserta label Traefik — tidak perlu edit config proxy pusat atau setting ulang DNS Cloudflare.
- **Portal Dinamis (`portfolio.com`):** Halaman showcase mendeteksi container aktif secara real-time dari Traefik API, serta bisa diperkaya dengan deskripsi/tag/link repo lewat `portal/projects.json`.
- **Redirect `www` & Custom Fallback 404:** `www.portfolio.com` otomatis redirect ke `portfolio.com`, dan subdomain yang belum terdaftar/offline menampilkan halaman 404 custom.
- **Shared Database Engine (Hemat RAM VM):** 1 PostgreSQL, 1 MariaDB, dan 1 Redis berjalan di `db_net` (internal-only, tidak terekspos ke internet), dengan skrip pembuat DB & user terpisah per project.
- **Hybrid Build:** Project ringan bisa di-build langsung di VM; project berat (seperti Next.js) bisa di-build via GitHub Actions ke GHCR lalu di-pull sebagai image ringan di VM.

---

## 1. Testing Lokal (Sebelum Deploy ke VM)

1. Salin `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
2. Pastikan di `.env`:
   ```env
   BASE_DOMAIN=localhost
   PUBLIC_SCHEME=http
   COMPOSE_PROFILES=postgres,mariadb,redis
   ```
3. Jalankan Infra Hub:
   ```bash
   docker compose up -d --build
   ```
4. Buka di browser:
   - `http://localhost` → Portal dinamis
   - `http://www.localhost` → Redirect ke `http://localhost`
   - `http://apapun.localhost` → Halaman fallback custom 404
   - `http://localhost:8080` → Traefik Dashboard

---

## 2. Panduan Setup Cloudflare Tunnel (Domain Asli, dari Awal)

Pastikan domain Anda (misal `portfolio.com`) sudah ditambahkan ke akun Cloudflare dan nameserver-nya sudah mengarah ke Cloudflare.

### A. Atur SSL/TLS di Cloudflare
1. Buka Cloudflare Dashboard → pilih domain `portfolio.com`.
2. Masuk ke menu **SSL/TLS → Overview**, pilih mode **Full**.
3. Di menu **SSL/TLS → Edge Certificates**, pastikan **Always Use HTTPS** aktif.

### B. Buat Tunnel di Cloudflare Zero Trust
1. Buka **Cloudflare Zero Trust Dashboard** (`one.dash.cloudflare.com`).
2. Masuk ke **Networks → Tunnels → Create a tunnel**.
3. Pilih tipe **Cloudflared**, beri nama misalnya `kompilasi-vm`, lalu klik **Save tunnel**.
4. Pada bagian **Install and run a connector**, salin **Token** saja (teks panjang setelah `--token ...`), lalu simpan ke `.env` pada VM:
   ```env
   BASE_DOMAIN=portfolio.com
   PUBLIC_SCHEME=https
   COMPOSE_PROFILES=tunnel,postgres,mariadb,redis
   CLOUDFLARE_TUNNEL_TOKEN=eyJhIjoi...token_anda...
   ```

### C. Tambahkan Public Hostname (Wildcard) di Tunnel
Pada halaman konfigurasi tunnel tadi, buka tab **Published application routes (Public Hostname)** dan tambahkan **2 route** berikut:

1. **Root domain (`portfolio.com`):**
   - Subdomain: *(kosongkan)*
   - Domain: `portfolio.com`
   - Service Type: `HTTP`
   - URL: `traefik:80`
2. **Wildcard subdomain (`*.portfolio.com`):**
   - Subdomain: `*`
   - Domain: `portfolio.com`
   - Service Type: `HTTP`
   - URL: `traefik:80`

> **Catatan DNS:** Cloudflare biasanya otomatis membuatkan DNS CNAME saat Anda menambahkan Public Hostname. Pastikan di **DNS → Records** domain `portfolio.com` sudah ada dua record **Proxied (awan oranye)** yang mengarah ke `<TUNNEL_ID>.cfargotunnel.com`:
> - `CNAME` `@` → `<TUNNEL_ID>.cfargotunnel.com`
> - `CNAME` `*` → `<TUNNEL_ID>.cfargotunnel.com`
>
> Universal SSL Cloudflare Gratis mendukung subdomain tingkat-1 (`*.portfolio.com`, misalnya `project1.portfolio.com`). Hindari subdomain bertingkat seperti `a.b.portfolio.com`.

---

## 3. Menjalankan Infra Hub di VM Linux

Di VM Ubuntu/Debian Anda:

```bash
chmod +x scripts/*.sh
./scripts/setup.sh
```

Jika `.env` belum ada, skrip akan membuatkannya dari `.env.example`. Edit `.env` sesuai konfigurasi production (domain, password DB, dan `CLOUDFLARE_TUNNEL_TOKEN`), lalu jalankan ulang:

```bash
./scripts/setup.sh
```

### Mengakses Traefik Dashboard Secara Aman
Port `8080` hanya di-bind ke `127.0.0.1` pada VM (tidak terbuka ke publik). Untuk membukanya dari laptop Anda, gunakan SSH tunnel:

```bash
ssh -L 8080:127.0.0.1:8080 user@ip-vm-anda
```
Lalu buka `http://localhost:8080` di browser Anda.

---

## 4. Menambahkan Project Portofolio Baru

Setiap project tetap tinggal di repo masing-masing. Di VM, Anda bisa menyimpan semua repo project di folder terpisah (misal `/srv/projects/project1`, `/srv/projects/project2`, dst.).

1. Salin template yang sesuai dari folder `templates/` (`static-spa`, `node-fullstack`, `python-fastapi`, atau `php-laravel`) ke repo project Anda.
2. Sesuaikan nama service, router Traefik yang unik (misal `project1`), dan `SUBDOMAIN` + `BASE_DOMAIN`:
   ```yaml
   labels:
     - "traefik.enable=true"
     - "traefik.http.routers.project1.rule=Host(`project1.portfolio.com`)"
     - "traefik.http.routers.project1.entrypoints=web"
     - "traefik.http.services.project1.loadbalancer.server.port=3000"
   ```
3. Pastikan container terhubung ke external network `proxy_net` (dan `db_net` jika memakai shared DB).
4. Jalankan project:
   ```bash
   docker compose up -d --build
   ```
5. Selesai! Project langsung bisa diakses di `https://project1.portfolio.com` dan otomatis muncul di halaman utama `https://portfolio.com`.

### Untuk Project Berat (Next.js / Build Besar)
Agar laptop VM tidak kehabisan RAM saat `npm run build`, gunakan template `templates/github-actions/build-push-ghcr.yml` di repo project Anda (`.github/workflows/docker.yml`). GitHub Actions akan mem-build image, lalu di VM Anda cukup memakai `image: ghcr.io/username/repo:latest` dan menjalankan:
```bash
docker compose pull && docker compose up -d
```

---

## 5. Membuat Database Terisolasi di Shared DB

Gunakan `scripts/create-db.sh` untuk membuat database dan user khusus per project:

```bash
# PostgreSQL
./scripts/create-db.sh postgres project1_db project1_user PasswordKuat123

# MariaDB / MySQL
./scripts/create-db.sh mariadb project2_db project2_user PasswordKuat123
```

Skrip akan langsung menampilkan `DATABASE_URL` / variabel koneksi internal (`kompilasi_postgres:5432` atau `kompilasi_mariadb:3306`) yang bisa langsung dipakai container project selama container tersebut join ke network `db_net`.

---

## 6. Menambahkan Deskripsi & Tag di Halaman Portal (Opsional)

Project aktif otomatis muncul di `portfolio.com`. Jika ingin menambahkan deskripsi, kategori, badge tech stack, link GitHub, atau menampilkan project yang sedang offline, edit `portal/projects.json` (key harus sama dengan nama subdomain):

```json
{
  "projects": {
    "kasir-app": {
      "title": "Aplikasi Kasir UMKM",
      "description": "Sistem POS real-time dengan laporan penjualan harian.",
      "category": "Fullstack",
      "tags": ["Next.js", "PostgreSQL", "Redis"],
      "repo": "https://github.com/username/kasir-app",
      "featured": true,
      "showWhenOffline": true
    }
  }
}
```
Perubahan pada `portal/projects.json` langsung terbaca tanpa perlu restart container portal.

