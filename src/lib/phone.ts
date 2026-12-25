/**
 * Normalisasi nomor HP/WhatsApp ke format E.164.
 *
 * - Nomor Indonesia lokal (08xx) atau tanpa plus (628xx) diubah ke +628xx.
 * - Nomor internasional wajib diawali "+" dan kode negara yang valid.
 * - Spasi, tanda hubung, titik, dan tanda kurung yang umum dipakai dibuang.
 */
export function normalizePhoneNumber(input: string): string | null {
  const cleaned = input.trim().replace(/[\s\-().]/g, "");
  if (!cleaned) return null;

  if (/^0[0-9]{9,13}$/.test(cleaned)) {
    return `+62${cleaned.slice(1)}`;
  }

  if (/^62[0-9]{9,13}$/.test(cleaned)) {
    return `+${cleaned}`;
  }

  if (cleaned.startsWith("+62")) {
    return /^\+62[0-9]{9,13}$/.test(cleaned) ? cleaned : null;
  }

  if (/^\+[1-9][0-9]{7,14}$/.test(cleaned)) {
    return cleaned;
  }

  return null;
}
