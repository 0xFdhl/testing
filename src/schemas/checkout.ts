import { z } from "zod";
import { displaySizes } from "@/lib/products/types";
import { isCountryCode, type CountryCode } from "@/lib/countries";
import { normalizePhoneNumber } from "@/lib/phone";
import type { ShippingAddress } from "@/lib/orders/types";

const customerFields = {
  customerName: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(100, "Nama terlalu panjang"),
  customerEmail: z.string().trim().email("Email tidak valid"),
  customerPhone: z
    .string()
    .trim()
    .min(8, "Nomor HP tidak valid")
    .max(25, "Nomor HP tidak valid"),
};

const shippingFields = {
  shippingRecipientName: z
    .string()
    .trim()
    .max(100, "Nama penerima terlalu panjang")
    .optional(),
  shippingCountry: z
    .string()
    .trim()
    .refine((value) => isCountryCode(value.toUpperCase()), {
      message: "Pilih negara tujuan yang valid",
    })
    .transform((value) => value.toUpperCase() as CountryCode),
  shippingStreet: z
    .string()
    .trim()
    .min(5, "Alamat minimal 5 karakter")
    .max(300, "Alamat terlalu panjang"),
  shippingStreet2: z
    .string()
    .trim()
    .max(200, "Alamat baris 2 terlalu panjang")
    .optional(),
  shippingCity: z
    .string()
    .trim()
    .min(2, "Kota wajib diisi")
    .max(100, "Nama kota terlalu panjang"),
  shippingState: z
    .string()
    .trim()
    .min(2, "Provinsi / state / region wajib diisi")
    .max(100, "Nama provinsi / state terlalu panjang"),
  shippingPostalCode: z
    .string()
    .trim()
    .max(20, "Kode pos terlalu panjang")
    .optional(),
  shippingNotes: z
    .string()
    .trim()
    .max(300, "Catatan terlalu panjang")
    .optional(),
};

type LocationIssue = { path: string[]; message: string };

type LocationInput = {
  customerPhone: string;
  shippingCountry: CountryCode;
  shippingPostalCode?: string;
};

function validateLocation(data: LocationInput): LocationIssue[] {
  const issues: LocationIssue[] = [];
  const rawPhone = data.customerPhone.trim();
  const normalizedPhone = normalizePhoneNumber(rawPhone);

  if (!normalizedPhone) {
    issues.push({
      path: ["customerPhone"],
      message:
        "Nomor HP tidak valid. Contoh: 08123456789, +628123456789, atau +6591234567.",
    });
  } else if (data.shippingCountry === "ID") {
    if (!normalizedPhone.startsWith("+62")) {
      issues.push({
        path: ["customerPhone"],
        message: "Gunakan format nomor Indonesia (08xx atau +62).",
      });
    }
  } else if (!rawPhone.startsWith("+")) {
    issues.push({
      path: ["customerPhone"],
      message:
        "Untuk nomor internasional, awali dengan kode negara (+), contoh +6591234567.",
    });
  }

  const postalCode = data.shippingPostalCode?.trim() ?? "";
  if (data.shippingCountry === "ID") {
    if (!/^\d{5}$/.test(postalCode)) {
      issues.push({
        path: ["shippingPostalCode"],
        message: "Kode pos Indonesia harus 5 digit angka.",
      });
    }
  } else if (postalCode && !/^[A-Za-z0-9][A-Za-z0-9 -]{0,18}$/.test(postalCode)) {
    issues.push({
      path: ["shippingPostalCode"],
      message: "Format kode pos tidak valid.",
    });
  }

  return issues;
}

function normalizePhoneField<T extends { customerPhone: string }>(data: T): T {
  return {
    ...data,
    customerPhone: normalizePhoneNumber(data.customerPhone) ?? data.customerPhone,
  };
}

export type CheckoutShippingInput = {
  customerName: string;
  customerPhone: string;
  shippingRecipientName?: string;
  shippingStreet: string;
  shippingStreet2?: string;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode?: string;
  shippingCountry: string;
  shippingNotes?: string;
};

export function toShippingAddress(input: CheckoutShippingInput): ShippingAddress {
  const recipientName = input.shippingRecipientName?.trim() || input.customerName.trim();
  const street2 = input.shippingStreet2?.trim();
  const postalCode = input.shippingPostalCode?.trim();
  const notes = input.shippingNotes?.trim();
  return {
    recipientName,
    phone: normalizePhoneNumber(input.customerPhone) ?? input.customerPhone,
    street: input.shippingStreet.trim(),
    ...(street2 ? { street2 } : {}),
    city: input.shippingCity.trim(),
    state: input.shippingState.trim(),
    ...(postalCode ? { postalCode } : {}),
    country: input.shippingCountry.trim().toUpperCase(),
    ...(notes ? { notes } : {}),
  };
}

export const cartLineItemSchema = z.object({
  productSlug: z.string().min(1),
  size: z.enum(displaySizes, { message: "Ukuran tidak valid" }),
  quantity: z.coerce
    .number()
    .int()
    .min(1, "Minimal 1 item")
    .max(10, "Maksimal 10 item per produk"),
});

export const cartCheckoutSchema = z
  .object({
    items: z
      .array(cartLineItemSchema)
      .min(1, "Cart kosong")
      .max(20, "Terlalu banyak item"),
    ...customerFields,
    ...shippingFields,
  })
  .strict()
  .superRefine((data, ctx) => {
    for (const issue of validateLocation(data)) {
      ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
    }
  })
  .transform(normalizePhoneField);

export type CartCheckoutInput = z.infer<typeof cartCheckoutSchema>;

export const checkoutSchema = z
  .object({
    productSlug: z.string().min(1, "Produk wajib dipilih"),
    size: z.enum(displaySizes, { message: "Ukuran tidak valid" }),
    quantity: z.coerce
      .number()
      .int("Jumlah harus bilangan bulat")
      .min(1, "Minimal 1 item")
      .max(10, "Maksimal 10 item per order"),
    ...customerFields,
    ...shippingFields,
  })
  .strict()
  .superRefine((data, ctx) => {
    for (const issue of validateLocation(data)) {
      ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
    }
  })
  .transform(normalizePhoneField);

export type CheckoutInput = z.infer<typeof checkoutSchema>;
