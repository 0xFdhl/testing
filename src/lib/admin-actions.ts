"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import {
  authenticateAdmin,
  clearSessionCookie,
  createSessionToken,
  requireAdmin,
  setSessionCookie,
} from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { getXenditMode } from "@/lib/xendit/config";
import { reconcilePayment } from "@/lib/payments/reconcile";
import { processPaymentWebhook } from "@/lib/payments/webhooks";
import {
  ImageValidationError,
  StorageConfigError,
  maxUploadBytes,
  deleteProductImages,
  uploadProductImage,
} from "@/lib/storage";
import {
  loginSchema,
  productFormSchema,
  settingsSchema,
  updateOrderStatusSchema,
  updateShipmentSchema,
  displaySizes,
} from "@/schemas/admin";
import { updateOrderShipment } from "@/lib/orders";
import {
  SHIPPING_COST_ID_KEY,
  SHIPPING_COST_INTL_KEY,
} from "@/lib/shipping-cost";

export type ActionResult = {
  success: boolean;
  error?: string;
};

export type UploadResult = ActionResult & { url?: string };

export async function loginAction(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const session = await authenticateAdmin(parsed.data.email, parsed.data.password);
  if (!session) {
    return { success: false, error: "Invalid email or password" };
  }

  const token = await createSessionToken(session);
  await setSessionCookie(token);
  redirect("/admin/dashboard");
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/admin/login");
}

export async function createProductAction(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const session = await requireAdmin();
  const raw = parseProductFormData(formData);
  const parsed = productFormSchema.safeParse(raw);

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const data = parsed.data;
  const sizes = displaySizes.filter((s) => s in data.stock);

  try {
    const product = await prisma.product.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description,
        category: data.category,
        price: data.price,
        images: data.images,
        sizes,
        stock: data.stock,
        badge: data.badge || null,
        colorLabel: data.colorLabel || null,
        fitNote: data.fitNote || null,
        sizingInfo: data.sizingInfo.filter(Boolean),
        shippingInfo: data.shippingInfo.filter(Boolean),
        returnsInfo: data.returnsInfo.filter(Boolean),
      },
    });

    await logAudit(session, "CREATE", "Product", product.id, { name: product.name });
    revalidatePath("/admin/products");
    revalidateTag("products", "max");
    redirect(`/admin/products/${product.id}/edit`);
  } catch {
    return { success: false, error: "Failed to create product. Slug may already exist." };
  }
}

export async function updateProductAction(
  productId: string,
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const session = await requireAdmin();

  const existing = await prisma.product.findUnique({
    where: { id: productId },
    select: { images: true },
  });
  if (!existing) {
    return { success: false, error: "Product not found" };
  }

  const photosAllowed =
    session.role === "SUPERADMIN" || (await getAdminsCanEditPhotos());

  const raw = parseProductFormData(formData);
  if (!photosAllowed) {
    raw.images = existing.images;
  }

  const parsed = productFormSchema.safeParse(raw);

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const data = parsed.data;
  const sizes = displaySizes.filter((s) => s in data.stock);

  try {
    const product = await prisma.product.update({
      where: { id: productId },
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description,
        category: data.category,
        price: data.price,
        images: data.images,
        sizes,
        stock: data.stock,
        badge: data.badge || null,
        colorLabel: data.colorLabel || null,
        fitNote: data.fitNote || null,
        sizingInfo: data.sizingInfo.filter(Boolean),
        shippingInfo: data.shippingInfo.filter(Boolean),
        returnsInfo: data.returnsInfo.filter(Boolean),
      },
    });

    const removedImages = existing.images.filter((url) => !data.images.includes(url));
    try {
      await deleteProductImages(productId, removedImages);
    } catch (error) {
      console.error("Failed to remove obsolete product images from storage", error);
    }

    await logAudit(session, "UPDATE", "Product", product.id, { name: product.name });
    revalidatePath("/admin/products");
    revalidatePath(`/admin/products/${productId}/edit`);
    revalidateTag("products", "max");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to update product" };
  }
}

export async function deleteProductAction(productId: string): Promise<ActionResult> {
  const session = await requireAdmin();

  try {
    const existing = await prisma.product.findUnique({
      where: { id: productId },
      select: { images: true },
    });
    const product = await prisma.product.delete({ where: { id: productId } });
    try {
      await deleteProductImages(productId, existing?.images ?? []);
    } catch (error) {
      console.error("Failed to remove deleted product images from storage", error);
    }
    await logAudit(session, "DELETE", "Product", productId, { name: product.name });
    revalidatePath("/admin/products");
    revalidateTag("products", "max");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to delete product" };
  }
}

export async function uploadProductImageAction(
  productId: string,
  formData: FormData,
): Promise<UploadResult> {
  const session = await requireAdmin();
  const allowed = session.role === "SUPERADMIN" || (await getAdminsCanEditPhotos());
  if (!allowed) {
    return { success: false, error: "Photo editing is disabled by SUPERADMIN." };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { success: false, error: "Tidak ada file yang dipilih." };
  }
  if (file.size > maxUploadBytes()) {
    const mb = (maxUploadBytes() / (1024 * 1024)).toFixed(1);
    return { success: false, error: `Ukuran melebihi ${mb} MB.` };
  }

  try {
    const existing = await prisma.product.findUnique({
      where: { id: productId },
      select: { images: true, name: true },
    });
    if (!existing) return { success: false, error: "Product tidak ditemukan." };

    const { url, path } = await uploadProductImage(productId, file);

    // Atomic append avoids losing an image when two uploads finish together.
    await prisma.product.update({
      where: { id: productId },
      data: { images: { push: url } },
    });

    await logAudit(session, "UPLOAD_IMAGE", "Product", productId, {
      name: existing.name,
      path,
    });
    revalidatePath(`/admin/products/${productId}/edit`);
    revalidateTag("products", "max");
    return { success: true, url };
  } catch (err) {
    if (err instanceof ImageValidationError || err instanceof StorageConfigError) {
      return { success: false, error: err.message };
    }
    return { success: false, error: "Upload gagal. Coba lagi." };
  }
}

export async function updateOrderStatusAction(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const session = await requireAdmin();
  const parsed = updateOrderStatusSchema.safeParse({
    externalId: formData.get("externalId"),
    status: formData.get("status"),
  });

  if (!parsed.success) {
    return { success: false, error: "Invalid input" };
  }

  const { externalId, status } = parsed.data;
  try {
    const verifiedStatus = await reconcilePayment(externalId);
    if (verifiedStatus !== status) return { success: false, error: `Gateway confirms ${verifiedStatus}. Financial status cannot be overridden manually.` };

    await logAudit(session, "UPDATE_STATUS", "Order", externalId, { status });
    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${externalId}`);
    return { success: true };
  } catch {
    return { success: false, error: "Failed to update order status" };
  }
}

export async function updateShipmentAction(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const session = await requireAdmin();
  const parsed = updateShipmentSchema.safeParse({
    externalId: formData.get("externalId"),
    fulfillmentStatus: formData.get("fulfillmentStatus"),
    shippingCourier: formData.get("shippingCourier") ?? "",
    trackingNumber: formData.get("trackingNumber") ?? "",
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid shipment input",
    };
  }

  const { externalId, fulfillmentStatus, shippingCourier, trackingNumber } = parsed.data;

  try {
    const result = await updateOrderShipment(externalId, {
      fulfillmentStatus,
      shippingCourier,
      trackingNumber,
    });
    if (!result.ok) return { success: false, error: result.error };

    await logAudit(session, "UPDATE_SHIPMENT", "Order", externalId, {
      fulfillmentStatus,
      shippingCourier: result.order.shippingCourier ?? null,
      trackingNumber: result.order.trackingNumber ?? null,
    });
    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${externalId}`);
    return { success: true };
  } catch {
    return { success: false, error: "Failed to update shipment" };
  }
}

export async function retryWebhookAction(eventId: string): Promise<ActionResult> {
  const session = await requireAdmin();

  const event = await prisma.webhookEvent.findUnique({ where: { eventId } });
  if (!event) return { success: false, error: "Webhook event not found" };
  if (event.status === "processed") {
    return { success: false, error: "Event already processed" };
  }

  try {
    if (!eventId.startsWith("stripe:") && !eventId.startsWith("xendit:")) return { success: false, error: "Legacy event requires manual provider reconciliation." };
    await processPaymentWebhook(eventId.startsWith("stripe:") ? "stripe" : "xendit", event.payload);

    await prisma.webhookEvent.update({
      where: { eventId },
      data: {
        status: "processed",
        processedAt: new Date(),
      },
    });

    await logAudit(session, "RETRY", "WebhookEvent", eventId);
    revalidatePath("/admin/webhooks");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to retry webhook" };
  }
}

export async function updateSettingsAction(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const session = await requireAdmin();
  if (session.role !== "SUPERADMIN") return { success: false, error: "SUPERADMIN required." };
  const parsed = settingsSchema.safeParse({
    xenditMode: formData.get("xenditMode"),
    appUrl: formData.get("appUrl"),
    adminsCanEditPhotos:
      formData.get("adminsCanEditPhotos") === "on" ? "on" : "off",
    shippingCostId: String(formData.get("shippingCostId") ?? ""),
    shippingCostIntl: String(formData.get("shippingCostIntl") ?? ""),
  });

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const {
    xenditMode,
    appUrl,
    adminsCanEditPhotos,
    shippingCostId,
    shippingCostIntl,
  } = parsed.data;
  if (xenditMode !== getXenditMode()) return { success: false, error: "Payment mode is deployment configuration; it cannot be changed from the dashboard." };

  await prisma.appSetting.upsert({
    where: { key: "xendit_mode" },
    create: { key: "xendit_mode", value: xenditMode, updatedBy: session.email },
    update: { value: xenditMode, updatedBy: session.email },
  });

  await prisma.appSetting.upsert({
    where: { key: "app_url" },
    create: { key: "app_url", value: appUrl, updatedBy: session.email },
    update: { value: appUrl, updatedBy: session.email },
  });

  if (session.role === "SUPERADMIN") {
    await prisma.appSetting.upsert({
      where: { key: "admins_can_edit_photos" },
      create: {
        key: "admins_can_edit_photos",
        value: adminsCanEditPhotos,
        updatedBy: session.email,
      },
      update: {
        value: adminsCanEditPhotos,
        updatedBy: session.email,
      },
    });
  }

  await saveOptionalSetting(
    SHIPPING_COST_ID_KEY,
    shippingCostId,
    session.email,
  );
  await saveOptionalSetting(
    SHIPPING_COST_INTL_KEY,
    shippingCostIntl,
    session.email,
  );

  await logAudit(session, "UPDATE", "Settings", undefined, {
    xenditMode,
    appUrl,
    adminsCanEditPhotos,
    shippingCostId,
    shippingCostIntl,
  });
  revalidatePath("/admin/settings");
  revalidatePath("/checkout");
  return { success: true };
}

async function saveOptionalSetting(
  key: string,
  value: number | null,
  updatedBy: string,
): Promise<void> {
  if (value === null) {
    await prisma.appSetting.deleteMany({ where: { key } });
    return;
  }
  await prisma.appSetting.upsert({
    where: { key },
    create: { key, value: String(value), updatedBy },
    update: { value: String(value), updatedBy },
  });
}

function parseProductFormData(formData: FormData) {
  const images = formData.getAll("images").map(String).filter(Boolean);
  const stock: Record<string, number> = {};
  for (const size of displaySizes) {
    stock[size] = Number(formData.get(`stock_${size}`) ?? 0);
  }

  return {
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: formData.get("description") ?? "",
    category: formData.get("category"),
    price: formData.get("price"),
    images,
    stock,
    badge: formData.get("badge") || undefined,
    colorLabel: formData.get("colorLabel") || undefined,
    fitNote: formData.get("fitNote") || undefined,
    sizingInfo: formData.getAll("sizingInfo").map(String),
    shippingInfo: formData.getAll("shippingInfo").map(String),
    returnsInfo: formData.getAll("returnsInfo").map(String),
  };
}

export async function getEffectiveXenditMode(): Promise<"test" | "live"> {
  return getXenditMode();
}

export async function getEffectiveAppUrl(): Promise<string> {
  const setting = await prisma.appSetting.findUnique({
    where: { key: "app_url" },
  });
  return setting?.value ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

export async function getAdminsCanEditPhotos(): Promise<boolean> {
  const setting = await prisma.appSetting.findUnique({
    where: { key: "admins_can_edit_photos" },
  });
  if (setting?.value === "off") return false;
  return true;
}
