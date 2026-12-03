# RuangSaldo

Aplikasi pengelolaan transaksi pribadi dan patungan grup menggunakan Next.js App Router, Supabase Auth, Prisma, dan PostgreSQL.

## Menjalankan secara lokal

1. Gunakan Node.js 22 atau lebih baru dan buat project Supabase.
2. Salin `.env.example` menjadi `.env.local`, lalu isi URL/key Supabase dan dua connection string database.
   - `DATABASE_URL`: Supabase transaction pooler port `6543` dengan parameter `pgbouncer=true`.
   - `DIRECT_URL`: koneksi direct PostgreSQL port `5432`, dipakai Prisma untuk operasi schema.
   - `ADMIN_EMAILS`: daftar email admin yang dipisahkan koma dan boleh membuka halaman `/admin`.
3. Pada Supabase Authentication, aktifkan provider Google, atur **Site URL** ke origin production, dan tambahkan URL callback berikut ke **Redirect URLs**:
   - `http://localhost:3000/auth/callback`
   - URL production Vercel Anda, misalnya `https://nama-aplikasi.vercel.app/auth/callback`
4. Pasang dependency, siapkan schema, kemudian jalankan:

   ```sh
   npm install
   npx prisma generate
   npx prisma db push
   npm run dev
   ```

`db push` membuat tabel awal langsung dari `prisma/schema.prisma`. Untuk perubahan schema berikutnya di alur production, buat dan commit migration dengan `npx prisma migrate dev --name nama-perubahan`, lalu jalankan `npm run db:migrate` saat deployment.

## Pemeriksaan

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

Algoritma saldo murni di `lib/split-algorithm.ts` diuji tanpa koneksi database:

Tes tersebut menggunakan fitur type stripping Node.js 22.

## Deploy ke Vercel

Impor repository ke Vercel, atur framework preset Next.js, dan masukkan variabel yang sama dengan `.env.example` pada **Project Settings → Environment Variables**. Atur **Site URL** Supabase ke origin deployment production dan pastikan callback production ada di daftar **Redirect URLs**. Callback mengarahkan pengguna kembali ke origin yang memulai login. Jalankan `npx prisma db push` sekali terhadap database Supabase sebelum pengguna pertama kali masuk, atau gunakan migration yang sudah di-commit melalui script `db:migrate`.

Vercel menyediakan `VERCEL_URL` secara otomatis. Tambahkan origin `https://$VERCEL_URL` atau domain production ke daftar redirect URL Supabase; preview deployments dapat ditambahkan dengan pola URL preview yang sesuai kebijakan project Supabase.

## Catatan keamanan

- Server Actions memvalidasi payload dengan Zod dan menentukan identitas pengguna dari Supabase session, bukan dari input form.
- Query transaksi pribadi dan grup memeriksa kepemilikan/keanggotaan di sisi server.
- Halaman `/admin` dibatasi di sisi server ke email yang tercantum pada `ADMIN_EMAILS`.
- Jangan pernah menambahkan `service_role` key atau kredensial database ke variabel berawalan `NEXT_PUBLIC_`.
