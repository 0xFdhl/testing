import type { Metadata } from "next";
import { PolicyLayout, PolicySection } from "@/components/legal/policy-layout";

export const metadata: Metadata = {
  title: "Kebijakan Pengiriman",
  description:
    "Informasi ongkos kirim domestik dan internasional, perkiraan waktu pengiriman, pelacakan paket, serta ketentuan bea dan pajak impor.",
};

export default function ShippingPolicyPage() {
  return (
    <PolicyLayout title="Kebijakan pengiriman" effectiveDate="25 Desember 2026">
      <PolicySection title="Area pengiriman">
        <p>
          Kami mengirim ke seluruh Indonesia dan ke hampir semua negara tujuan
          yang tersedia di halaman checkout. Pilihan negara tujuan menentukan
          metode pembayaran: tujuan Indonesia diproses melalui Xendit dalam
          Rupiah (IDR), sedangkan tujuan di luar Indonesia diproses melalui
          Stripe dalam Dolar AS (USD).
        </p>
      </PolicySection>

      <PolicySection title="Ongkos kirim">
        <p>
          Ongkos kirim dihitung sebagai tarif tetap per pesanan berdasarkan zona
          tujuan dan ditampilkan secara terpisah dari subtotal produk sebelum
          pembayaran:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Domestik (Indonesia): tarif tetap dalam IDR.</li>
          <li>
            Internasional (selain Indonesia): tarif tetap dalam IDR yang
            dikonversi ke USD saat checkout.
          </li>
          <li>
            Jika ongkos kirim untuk zona tujuan belum diatur, checkout untuk
            zona tersebut akan dinonaktifkan sampai tarif tersedia.
          </li>
        </ul>
      </PolicySection>

      <PolicySection title="Perkiraan waktu pengiriman">
        <p>
          Pesanan diproses setelah pembayaran terkonfirmasi. Perkiraan waktu
          pengiriman dari tangan kurir adalah 2–7 hari kerja untuk Indonesia
          dan 7–21 hari kerja untuk internasional, tergantung negara tujuan,
          layanan kurir, dan proses bea cukai. Estimasi ini bukan jaminan waktu
          tiba.
        </p>
      </PolicySection>

      <PolicySection title="Pelacakan paket">
        <p>
          Setelah paket diserahkan ke kurir, nomor resi dan tautan pelacakan
          akan muncul di halaman detail pesanan di akun kamu. Pastikan alamat,
          nomor telepon, dan kode pos yang kamu isi benar dan lengkap agar
          pengiriman tidak tertunda.
        </p>
      </PolicySection>

      <PolicySection title="Bea masuk, pajak, dan biaya impor">
        <p>
         Untuk pengiriman internasional, bea masuk, pajak pertambahan nilai
          (VAT/GST), bea cukai, dan biaya penanganan impor lainnya ditetapkan
          oleh otoritas negara tujuan dan menjadi tanggung jawab pembeli. Biaya
          tersebut tidak termasuk dalam harga produk maupun ongkos kirim yang
          dibayarkan di checkout. Pembeli diharapkan memeriksa ketentuan impor
          negaranya masing-masing sebelum melakukan pembelian.
        </p>
      </PolicySection>

      <PolicySection title="Kegagalan pengiriman">
        <p>
          Jika paket dikembalikan ke pengirim karena alamat tidak lengkap, pembeli
          tidak dapat dihubungi, atau paket tidak diambil di kantor kurir sesuai
          batas waktu, biaya pengiriman ulang dapat dibebankan kepada pembeli.
          Hubungi kami melalui kontak di footer situs untuk bantuan.
        </p>
      </PolicySection>
    </PolicyLayout>
  );
}
