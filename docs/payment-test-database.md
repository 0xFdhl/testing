# Database tes pembayaran lokal

PostgreSQL lokal proyek ini berjalan di `127.0.0.1:5432`. Aku sudah menyiapkan
database terpisah `sample_01_payment_test` dan role terbatas dengan nama yang
sama. Role tersebut tidak punya hak membuat database, role, atau menjadi
superuser. Password-nya hanya untuk tes lokal.

Tes integrasi membuat skema acak di database ini, menjalankan migrasi di
skema tersebut, lalu menghapus skema setelah selesai. Jangan arahkan
`PAYMENT_TEST_DATABASE_URL` ke database aplikasi atau produksi.

## Menjalankan di Windows PowerShell

Set URL hanya untuk terminal saat ini:

```powershell
$env:PAYMENT_TEST_DATABASE_URL = "postgresql://sample_01_payment_test:PASSWORD_ROLE_LOKAL@127.0.0.1:5432/sample_01_payment_test"
```

Ganti `PASSWORD_ROLE_LOKAL` dengan password role lokal yang kamu buat.

Jalankan tes pembayaran integrasi:

```powershell
.\node_modules\.bin\vitest.cmd run src/lib/payments/payment.integration.test.ts -t '^(?!.*atomically throttles concurrent admin attempts).*$'
```

Filter nama tes mengecualikan satu tes pembatasan login admin yang berada di
berkas integrasi ini, karena tes tersebut bukan bagian dari alur pembayaran.
Tanpa filter, 14 tes pembayaran tetap lulus, tetapi tes login admin saat ini
gagal pada pengecekan record throttle.

Tes memakai gateway tiruan: tidak menghubungi Stripe/Xendit dan tidak membuat
pembayaran nyata. Tes akan menghapus skema acaknya sendiri setelah selesai;
database `sample_01_payment_test` dan PostgreSQL lokal tetap tersedia untuk tes
berikutnya.
