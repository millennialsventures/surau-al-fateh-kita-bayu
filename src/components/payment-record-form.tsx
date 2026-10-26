"use client";

import { useRef, useState, useTransition } from "react";

import { Icon } from "@/components/icon";
import {
  ACCEPTED_RECEIPT_MIME_TYPES,
  MAX_RECEIPT_FILE_SIZE,
  PAYMENT_TYPES,
  getPaymentTypeLabel,
  type PaymentType,
} from "@/lib/payments";
import { submitPaymentRecordAction } from "@/app/(site)/donate/actions";

interface PaymentRecordFormProps {
  /** Preselected payment type. Defaults to the first entry in PAYMENT_TYPES. */
  defaultType?: PaymentType;
  /** When true, the category is shown as a fixed label instead of a dropdown. */
  lockType?: boolean;
  title?: string;
  description?: string;
}

export function PaymentRecordForm({
  defaultType,
  lockType = false,
  title = "Rekod & Sahkan Pembayaran Anda",
  description = "Selesai memindahkan wang melalui DuitNow atau bank di atas? Lengkapkan borang ringkas ini supaya Bendahari dapat merekodkan sumbangan anda.",
}: PaymentRecordFormProps) {
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState<string | null>(null);
  const [referenceId, setReferenceId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setFormError(null);
    setPreviewName(null);

    if (!file) return;

    if (file.size > MAX_RECEIPT_FILE_SIZE) {
      setFormError("Saiz resit melebihi had maksimum 5MB.");
      e.target.value = "";
      return;
    }

    if (!ACCEPTED_RECEIPT_MIME_TYPES.includes(file.type as (typeof ACCEPTED_RECEIPT_MIME_TYPES)[number])) {
      setFormError("Format resit tidak disokong. Gunakan JPG, PNG, WEBP atau PDF.");
      e.target.value = "";
      return;
    }

    setPreviewName(file.name);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await submitPaymentRecordAction(formData);
      if (!res.success) {
        setFormError(res.message ?? "Gagal menghantar rekod pembayaran. Sila cuba lagi.");
        return;
      }
      setReferenceId(res.referenceId ?? null);
      setSuccessMessage(res.message ?? null);
    });
  }

  if (referenceId) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-hairline bg-white p-6 sm:p-10 shadow-xl text-center">
        <div className="mx-auto size-16 rounded-full bg-brand-50 text-forest flex items-center justify-center shadow-xs">
          <Icon name="check" size={32} />
        </div>

        <h2 className="mt-5 font-display text-2xl font-extrabold text-forest">
          Rekod Pembayaran Diterima!
        </h2>

        <p className="mt-3 text-sm text-ink-soft leading-relaxed max-w-md mx-auto">
          Terima kasih atas sumbangan anda. Bendahari akan menyemak resit yang dimuat naik.
        </p>

        <div className="mt-6 rounded-2xl bg-sand p-5 border border-hairline flex justify-between items-center text-sm">
          <span className="text-ink-soft">No. Rujukan:</span>
          <span className="font-mono font-bold text-forest text-base select-all">
            {referenceId}
          </span>
        </div>

        {successMessage ? (
          <p className="mt-4 text-xs text-ink-soft">{successMessage}</p>
        ) : null}

        <p className="mt-6 text-xs text-ink-soft">
          Sila simpan resit transaksi bank/DuitNow anda sendiri untuk rujukan peribadi.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-2xl rounded-3xl border border-hairline bg-white p-6 sm:p-10 shadow-xl"
    >
      <div className="border-b border-hairline pb-6">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-forest">{title}</h2>
        <p className="mt-2 text-sm text-ink-soft leading-relaxed">{description}</p>
      </div>

      {formError ? (
        <div className="mt-6 rounded-2xl bg-red-50 p-4 border border-red-200 text-red-700 text-sm flex items-center gap-3">
          <Icon name="close" size={18} className="shrink-0 text-red-500" />
          <span>{formError}</span>
        </div>
      ) : null}

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="jumlah" className="block text-xs font-bold text-forest uppercase tracking-wider mb-1.5">
            Jumlah (RM) <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            id="jumlah"
            name="jumlah"
            required
            min={1}
            step="0.01"
            placeholder="Contoh: 50"
            className="w-full rounded-xl border border-hairline bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink-soft/50 focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
          />
        </div>

        <div>
          <label htmlFor="jenisPembayaran" className="block text-xs font-bold text-forest uppercase tracking-wider mb-1.5">
            Jenis Pembayaran <span className="text-red-500">*</span>
          </label>
          {lockType && defaultType ? (
            <>
              <input type="hidden" name="jenisPembayaran" value={defaultType} />
              <div className="flex items-center rounded-xl border border-hairline bg-sand px-4 py-2.5 text-sm font-semibold text-forest">
                {getPaymentTypeLabel(defaultType)}
              </div>
            </>
          ) : (
            <select
              id="jenisPembayaran"
              name="jenisPembayaran"
              required
              defaultValue={defaultType ?? PAYMENT_TYPES[0].value}
              className="w-full rounded-xl border border-hairline bg-white px-4 py-2.5 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
            >
              {PAYMENT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          )}
        </div>

        <div>
          <label htmlFor="namaPenuh" className="block text-xs font-bold text-forest uppercase tracking-wider mb-1.5">
            Nama Penuh <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="namaPenuh"
            name="namaPenuh"
            required
            placeholder="Contoh: Ahmad bin Abdullah"
            className="w-full rounded-xl border border-hairline bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink-soft/50 focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
          />
        </div>

        <div>
          <label htmlFor="email" className="block text-xs font-bold text-forest uppercase tracking-wider mb-1.5">
            Alamat E-mel <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            id="email"
            name="email"
            required
            placeholder="Contoh: ahmad@gmail.com"
            className="w-full rounded-xl border border-hairline bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink-soft/50 focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="catatan" className="block text-xs font-bold text-forest uppercase tracking-wider mb-1.5">
            Catatan (Pilihan)
          </label>
          <input
            type="text"
            id="catatan"
            name="catatan"
            placeholder="Contoh: Nama program/acara berkaitan"
            className="w-full rounded-xl border border-hairline bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink-soft/50 focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="resit" className="block text-xs font-bold text-forest uppercase tracking-wider mb-1.5">
            Resit Pembayaran <span className="text-red-500">*</span>
          </label>
          <input
            ref={fileInputRef}
            id="resit"
            name="resit"
            type="file"
            required
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={handleFileChange}
            className="block w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-xs text-ink file:mr-3 file:rounded-full file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-forest"
          />
          <p className="mt-1.5 text-[0.7rem] text-ink-soft">
            {previewName ? `Dipilih: ${previewName} — ` : ""}Format JPG, PNG, WEBP atau PDF, maksimum 5MB.
          </p>
        </div>
      </div>

      <div className="mt-8 pt-6 border-t border-hairline">
        <button
          type="submit"
          disabled={isPending}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-forest px-8 py-3.5 text-sm font-bold text-white shadow-md hover:bg-forest-600 transition-all disabled:opacity-50"
        >
          {isPending ? (
            <>
              <div className="size-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              <span>Menghantar...</span>
            </>
          ) : (
            <>
              <Icon name="upload" size={16} />
              <span>Hantar Rekod Pembayaran</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
