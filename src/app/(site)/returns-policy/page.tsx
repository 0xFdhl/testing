import type { Metadata } from "next";
import { PolicyLayout, PolicySection } from "@/components/legal/policy-layout";

export const metadata: Metadata = {
  title: "Kebijakan Pengembalian",
  description:
    "Ketentuan pengembalian dan penukaran produk, termasuk kondisi barang, batas waktu, serta biaya pengiriman.",
};

export default function ReturnsPolicyPage() {
  return (
    <PolicyLayout title="Kebijakan pengembalian" effectiveDate="25 Desember 2026">
      <PolicySection title="Batas waktu pengajuan">
        <p>
          Pengajuan pengembalian atau penukaran dapat dilakukan maksimal 7 hari
          kalender setelah paket diterima. Sertakan nomor pesanan dan foto
          produk untuk mempercepat proses pengecekan.
        </p>
      </PolicySection>

      <PolicySection title="Kondisi produk yang dapat dikembalikan">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Produk dikembalikan dalam kondisi baru, belum dipakai, belum dicuci,
            dan masih memiliki label/tag asli.
          </li>
          <li>
            Kemasan dan aksesori yang menyertai produk disertakan kembali.
          </li>
          <li>
            Produk yang diterima rusak, salah ukuran, atau tidak sesuai pesanan
            wajib disertai foto dan video unboxing bila tersedia.
          </li>
          <li>
            Produk yang dipakai, dicuci, diubah, atau rusak karena kelalaian
            pembeli tidak dapat dikembalikan.
          </li>
        </ul>
      </PolicySection>

      <PolicySection title="Proses pengembalian">
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            Hubungi kami melalui kontak di footer situs dengan menyertakan nomor
            pesanan dan alasan pengembalian.
          </li>
          <li>
            Tim kami akan mengonfirmasi kelayakan pengembalian dan memberikan
            instruksi pengiriman barang.
          </li>
          <li>
            Setelah barang diterima dan diperiksa, kami akan memproses penukaran
            atau pengembalian dana ke metode pembayaran asal.
          </li>
        </ol>
      </PolicySection>

      <PolicySection title="Biaya pengiriman pengembalian">
        <p>
          Biaya pengiriman untuk pengembalian atau penukaran akibat kesalahan
          kami (produk rusak/salah kirim) ditanggung oleh kami. Untuk
          pengembalian karena alasan pribadi (misalnya berubah pikiran atau
          ukuran tidak sesuai preferensi), biaya pengiriman pulang dan pengiriman
          ulang menjadi tanggung jawab pembeli.
        </p>
      </PolicySection>

      <PolicySection title="Pengembalian dana">
        <p>
          Pengembalian dana diproses ke metode pembayaran awal melalui payment
          gateway (Xendit untuk transaksi IDR atau Stripe untuk transaksi USD).
          Nilai ongkos kirim awal tidak dikembalikan kecuali pengembalian
          disebabkan oleh kesalahan kami. Waktu refleksi dana tergantung
          kebijakan bank atau penerbit kartu, umumnya 5–14 hari kerja.
        </p>
        <p>
          Untuk pengembalian internasional, bea masuk, pajak impor, dan biaya
          pengiriman lintas negara yang sudah dibayarkan pembeli tidak dapat
          dikembalikan oleh kami.
        </p>
      </PolicySection>
    </PolicyLayout>
  );
}
