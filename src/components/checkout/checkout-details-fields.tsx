"use client";

import { COUNTRIES } from "@/lib/countries";
import { cn } from "@/lib/utils";

type CheckoutDetailsFieldsProps = {
  country: string;
  onCountryChange: (country: string) => void;
  fieldErrors?: Record<string, string[]>;
  isPending: boolean;
};

export function CheckoutDetailsFields({
  country,
  onCountryChange,
  fieldErrors,
  isPending,
}: CheckoutDetailsFieldsProps) {
  const isIndonesia = country === "ID";

  return (
    <>
      <div className="space-y-5">
        <p className="text-[11px] font-semibold tracking-[0.2em] text-black/45 uppercase">
          Data pembeli
        </p>

        <Field
          id="customerName"
          name="customerName"
          label="Nama lengkap"
          placeholder="Nama sesuai identitas"
          disabled={isPending}
          errors={fieldErrors?.customerName}
        />
        <Field
          id="customerEmail"
          name="customerEmail"
          type="email"
          label="Email"
          placeholder="email@contoh.com"
          disabled={isPending}
          errors={fieldErrors?.customerEmail}
        />
        <Field
          id="customerPhone"
          name="customerPhone"
          type="tel"
          label="No. WhatsApp / HP"
          placeholder="08123456789 atau +6591234567"
          disabled={isPending}
          errors={fieldErrors?.customerPhone}
        />
      </div>

      <div className="space-y-5">
        <p className="text-[11px] font-semibold tracking-[0.2em] text-black/45 uppercase">
          Alamat pengiriman
        </p>

        <div>
          <label
            htmlFor="shippingCountry"
            className="mb-2 block text-sm font-medium text-black"
          >
            Negara tujuan
          </label>
          <select
            id="shippingCountry"
            name="shippingCountry"
            value={country}
            onChange={(event) => onCountryChange(event.target.value)}
            disabled={isPending}
            required
            className="w-full rounded-md border border-black/20 bg-white px-3 py-2.5 text-sm text-black outline-none transition-colors focus:border-black focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 focus-visible:ring-offset-white"
          >
            {COUNTRIES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </select>
          {fieldErrors?.shippingCountry?.map((msg) => (
            <p key={msg} className="mt-1.5 text-xs text-red-600">
              {msg}
            </p>
          ))}
        </div>

        <Field
          id="shippingRecipientName"
          name="shippingRecipientName"
          label="Nama penerima (opsional)"
          placeholder="Kosongkan jika sama dengan nama pembeli"
          disabled={isPending}
          required={false}
          errors={fieldErrors?.shippingRecipientName}
        />
        <Field
          id="shippingStreet"
          name="shippingStreet"
          label="Alamat lengkap"
          placeholder="Jalan, no. rumah / gedung, RT/RW, unit"
          disabled={isPending}
          errors={fieldErrors?.shippingStreet}
        />
        <Field
          id="shippingStreet2"
          name="shippingStreet2"
          label="Alamat baris 2 (opsional)"
          placeholder="Patokan, apartemen, lantai, kode unit"
          disabled={isPending}
          required={false}
          errors={fieldErrors?.shippingStreet2}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="shippingCity"
            name="shippingCity"
            label="Kota / Kabupaten"
            placeholder="Jakarta Selatan"
            disabled={isPending}
            errors={fieldErrors?.shippingCity}
          />
          <Field
            id="shippingState"
            name="shippingState"
            label="Provinsi / State / Region"
            placeholder="DKI Jakarta"
            disabled={isPending}
            errors={fieldErrors?.shippingState}
          />
        </div>
        <Field
          id="shippingPostalCode"
          name="shippingPostalCode"
          label={isIndonesia ? "Kode pos" : "Kode pos (opsional)"}
          placeholder={isIndonesia ? "12345" : "Contoh: 018956 / SW1A 1AA"}
          disabled={isPending}
          required={isIndonesia}
          errors={fieldErrors?.shippingPostalCode}
        />
        <Field
          id="shippingNotes"
          name="shippingNotes"
          label="Catatan (opsional)"
          placeholder="Instruksi kurir, patokan alamat, dll."
          disabled={isPending}
          required={false}
          errors={fieldErrors?.shippingNotes}
        />
      </div>
    </>
  );
}

type FieldProps = {
  id: string;
  name: string;
  label: string;
  placeholder: string;
  type?: string;
  disabled?: boolean;
  required?: boolean;
  errors?: string[];
};

function Field({
  id,
  name,
  label,
  placeholder,
  type = "text",
  disabled,
  required = true,
  errors,
}: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-black">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        className={cn(
          "w-full rounded-md border bg-white px-3 py-2.5 text-sm text-black outline-none transition-colors placeholder:text-black/30 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white",
          errors?.length
            ? "border-red-500 focus:border-red-600 focus-visible:ring-red-600"
            : "border-black/20 focus:border-black focus-visible:ring-black",
        )}
      />
      {errors?.map((msg) => (
        <p key={msg} className="mt-1.5 text-xs text-red-600">
          {msg}
        </p>
      ))}
    </div>
  );
}
