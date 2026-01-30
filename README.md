# Frontend Percetakan (Next.js)

## Setup

1. Install dependency:
   ```bash
   npm install
   ```

2. Copy env example:
   ```bash
   cp .env.example .env.local
   ```
   Sesuaikan `NEXT_PUBLIC_API_USER_URL` dan `NEXT_PUBLIC_API_JASA_URL` jika port backend berbeda.

3. Jalankan dev:
   ```bash
   npm run dev
   ```
   Buka http://localhost:3000

## API Setup

- **User API** (usermc-percetakan): `NEXT_PUBLIC_API_USER_URL` — default `http://localhost:8080`
- **Jasa API** (jasamc-percetakan): `NEXT_PUBLIC_API_JASA_URL` — default `http://localhost:8081`

Gunakan `apiUser()` dan `apiJasa()` dari `@/lib/api` untuk panggil backend.
