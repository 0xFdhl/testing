import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const productCategories = [
  "jacket",
  "snowboard",
  "ski",
  "goggles",
] as const;

export const displaySizes = ["XS", "S", "M", "L", "XL"] as const;

/**
 * Product images must use absolute URLs. Local image assets are not stored in this project.
 */
export const imageRef = z
  .string()
  .min(1, "Image ref is required")
  .refine(
    (v) =>
      /^https:\/\/.+/i.test(v) ||
      (process.env.NODE_ENV !== "production" && /^http:\/\/.+/i.test(v)),
    "Must be an absolute HTTPS URL",
  );

export const productFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z
    .string()
    .min(1, "Slug is required")
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase with hyphens"),
  description: z.string(),
  category: z.enum(productCategories),
  price: z.coerce.number().int().positive("Price must be positive"),
  images: z.array(imageRef).min(1, "At least one image"),
  stock: z.record(z.string(), z.coerce.number().int().min(0)),
  badge: z.string().optional(),
  colorLabel: z.string().optional(),
  fitNote: z.string().optional(),
  sizingInfo: z.array(z.string()),
  shippingInfo: z.array(z.string()),
  returnsInfo: z.array(z.string()),
});

export const orderStatusSchema = z.enum([
  "PENDING",
  "PAID",
  "EXPIRED",
  "CANCELLED",
]);

export const updateOrderStatusSchema = z.object({
  externalId: z.string().min(1),
  status: orderStatusSchema,
});

export const fulfillmentStatusSchema = z.enum([
  "UNFULFILLED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
]);

export const updateShipmentSchema = z
  .object({
    externalId: z.string().min(1),
    fulfillmentStatus: fulfillmentStatusSchema,
    shippingCourier: z
      .string()
      .trim()
      .max(60, "Nama kurir terlalu panjang")
      .optional(),
    trackingNumber: z
      .string()
      .trim()
      .max(80, "Nomor resi terlalu panjang")
      .regex(/^[A-Za-z0-9._-]*$/, "Nomor resi hanya boleh huruf, angka, titik, strip, underscore")
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.fulfillmentStatus === "SHIPPED" || data.fulfillmentStatus === "DELIVERED") {
      if (!data.shippingCourier) {
        ctx.addIssue({ code: "custom", path: ["shippingCourier"], message: "Kurir wajib diisi." });
      }
      if (!data.trackingNumber) {
        ctx.addIssue({ code: "custom", path: ["trackingNumber"], message: "Nomor resi wajib diisi." });
      }
    }
  });

const shippingCostSettingSchema = z
  .string()
  .trim()
  .default("")
  .refine(
    (value) =>
      value === "" ||
      (/^\d{1,10}$/.test(value) && Number(value) <= 2_147_483_647),
    "Ongkir harus angka bulat 0 atau lebih",
  )
  .transform((value) => (value === "" ? null : Number(value)));

const appUrlSchema = z
  .url("Invalid app URL")
  .refine(
    (value) => {
      try {
        const protocol = new URL(value).protocol;
        return protocol === "https:" || protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "App URL must use http or https" },
  );

export const settingsSchema = z.object({
  xenditMode: z.enum(["test", "live"]),
  appUrl: appUrlSchema,
  adminsCanEditPhotos: z.enum(["on", "off"]),
  shippingCostId: shippingCostSettingSchema,
  shippingCostIntl: shippingCostSettingSchema,
});

export type ProductFormInput = z.infer<typeof productFormSchema>;
