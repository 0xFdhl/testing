import type { Metadata } from "next";
import { PolicyLayout, PolicySection } from "@/components/legal/policy-layout";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description:
    "Cara kami mengumpulkan, menggunakan, menyimpan, dan melindungi data pribadi pelanggan.",
};

export default function PrivacyPolicyPage() {
  return (
    <PolicyLayout title="Kebijakan privasi" effectiveDate="25 Desember 2026">
      <PolicySection title="Data yang kami kumpulkan">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Identitas dan kontak: nama, alamat email, nomor telepon/WhatsApp.
          </li>
          <li>
            Alamat pengiriman: nama penerima, alamat jalan, kota, provinsi/region,
            kode pos, negara, dan catatan pengiriman.
          </li>
          <li>
            Informasi pesanan: produk yang dibeli, jumlah, total pembayaran,
            status pembayaran, status pengiriman, kurir, dan nomor resi.
          </li>
          <li>
            Data akun bila kamu masuk melalui penyedia autentikasi pihak ketiga.
          </li>
        </ul>
      </PolicySection>

      <PolicySection title="Penggunaan data">
        <p>Data tersebut kami gunakan untuk:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>memproses pesanan, pembayaran, dan pengiriman produk;</li>
          <li>menghubungi kamu terkait status pesanan atau kendala pengiriman;</li>
          <li>menyediakan riwayat pesanan dan pelacakan di halaman akun;</li>
          <li>mencegah penipuan, penyalahgunaan, dan menjaga keamanan layanan.</li>
        </ul>
      </PolicySection>

      <PolicySection title="Pembayaran dan pihak ketiga">
        <p>
          Pembayaran diproses oleh mitra payment gateway: Xendit untuk transaksi
          di Indonesia (IDR) dan Stripe untuk transaksi internasional (USD). Kami
          tidak menyimpan nomor kartu atau kredensial pembayaran lengkap; data
          pembayaran diproses langsung oleh penyedia layanan tersebut sesuai
          kebijakan privasi mereka. Data pengiriman dibagikan kepada kurir hanya
          untuk keperluan pengantaran paket.
        </p>
      </PolicySection>

      <PolicySection title="Penyimpanan dan keamanan">
        <p>
          Data pesanan dan alamat pengiriman disimpan di basis data yang dikelola
          secara aman dan hanya diakses oleh pihak yang membutuhkannya untuk
          memproses pesanan. Kami menyimpan data selama diperlukan untuk
          pemenuhan pesanan, kewajiban hukum, penyelesaian sengketa, dan
          pencatatan administratif.
        </p>
      </PolicySection>

      <PolicySection title="Hak kamu">
        <p>
          Kamu dapat meminta akses, koreksi, atau penghapusan data pribadi yang
          tidak lagi diperlukan untuk kewajiban hukum dengan menghubungi kontak
          yang tercantum di footer situs. Kamu juga dapat mengajukan pertanyaan
          mengenai penggunaan data pribadi kapan saja.
        </p>
      </PolicySection>
    </PolicyLayout>
  );
}
