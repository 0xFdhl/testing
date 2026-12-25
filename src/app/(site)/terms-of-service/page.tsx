import type { Metadata } from "next";
import { PolicyLayout, PolicySection } from "@/components/legal/policy-layout";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan",
  description:
    "Syarat dan ketentuan penggunaan situs serta pembelian produk, termasuk harga, pembayaran, pengiriman, dan hukum yang berlaku.",
};

export default function TermsOfServicePage() {
  return (
    <PolicyLayout title="Syarat & ketentuan" effectiveDate="25 Desember 2026">
      <PolicySection title="Penerimaan syarat">
        <p>
          Dengan mengakses situs dan melakukan pembelian, kamu dianggap telah
          membaca dan menyetujui syarat dan ketentuan ini. Kami dapat
          memperbarui ketentuan ini dari waktu ke waktu dan versi terbaru akan
          berlaku sejak dipublikasikan di halaman ini.
        </p>
      </PolicySection>

      <PolicySection title="Produk dan harga">
        <p>
          Harga produk ditampilkan dalam Rupiah (IDR). Untuk pembeli di luar
          Indonesia, total tagihan ditampilkan dan ditagihkan dalam Dolar AS
          (USD) melalui Stripe berdasarkan kurs konversi saat checkout. Total
          termasuk ongkos kirim yang berlaku untuk zona tujuan. Kami berhak
          membatalkan pesanan bila terjadi kesalahan harga atau stok yang tidak
          tersedia, dengan pengembalian dana penuh untuk pembayaran yang sudah
          diterima.
        </p>
      </PolicySection>

      <PolicySection title="Pembayaran">
        <p>
          Pembayaran untuk tujuan Indonesia diproses melalui Xendit dalam IDR,
          sedangkan pembayaran untuk tujuan internasional diproses melalui
          Stripe dalam USD. Pesanan diproses setelah pembayaran berhasil
          dikonfirmasi oleh gateway. Status pembayaran dan status pengiriman
          ditampilkan secara terpisah di halaman pesanan.
        </p>
      </PolicySection>

      <PolicySection title="Pengiriman dan pengembalian">
        <p>
          Ketentuan ongkos kirim, estimasi waktu, pelacakan paket, bea impor,
          serta pengembalian produk mengikuti Kebijakan Pengiriman dan
          Kebijakan Pengembalian yang merupakan bagian tidak terpisahkan dari
          syarat ini. Pembeli internasional bertanggung jawab atas bea masuk dan
          pajak impor di negara tujuan.
        </p>
      </PolicySection>

      <PolicySection title="Akun dan penggunaan layanan">
        <p>
          Kamu bertanggung jawab menjaga keamanan akun dan memberikan informasi
          yang benar saat melakukan pemesanan. Kami dapat menolak atau
          membatalkan transaksi yang terindikasi penipuan, penyalahgunaan, atau
          pelanggaran ketentuan.
        </p>
      </PolicySection>

      <PolicySection title="Kekayaan intelektual">
        <p>
          Seluruh konten situs, termasuk desain, gambar, logo, dan teks, adalah
          milik kami atau pihak yang memberi lisensi dan tidak boleh digunakan
          tanpa izin tertulis.
        </p>
      </PolicySection>

      <PolicySection title="Hukum yang berlaku">
        <p>
          Syarat dan ketentuan ini diatur oleh hukum Republik Indonesia. Sengketa
          yang timbul akan diselesaikan secara musyawarah terlebih dahulu, dan
          bila diperlukan melalui yurisdiksi yang berwenang di Indonesia.
        </p>
      </PolicySection>
    </PolicyLayout>
  );
}
