"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";

import { getAdminSupabase, isSupabaseConfigured } from "@/lib/supabase";
import {
  ACCEPTED_RECEIPT_MIME_TYPES,
  MAX_RECEIPT_FILE_SIZE,
  PAYMENT_RECEIPT_BUCKET,
  PAYMENT_TYPES,
  type PaymentType,
} from "@/lib/payments";

export interface SubmitPaymentResult {
  success: boolean;
  message?: string;
  referenceId?: string;
}

function sanitizeFilename(filename: string): string {
  return filename.replace(/[^a-zA-Z0-9.\-_]/g, "-");
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PAYMENT_TYPE_VALUES = PAYMENT_TYPES.map((type) => type.value);

export async function submitPaymentRecordAction(
  formData: FormData,
): Promise<SubmitPaymentResult> {
  const jenisPembayaran = String(formData.get("jenisPembayaran") ?? "");
  const jumlahRaw = String(formData.get("jumlah") ?? "");
  const namaPenuh = String(formData.get("namaPenuh") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const catatanRaw = formData.get("catatan");
  const catatan = typeof catatanRaw === "string" && catatanRaw.trim() ? catatanRaw.trim() : null;
  const file = formData.get("resit");

  if (!PAYMENT_TYPE_VALUES.includes(jenisPembayaran as PaymentType)) {
    return { success: false, message: "Sila pilih jenis pembayaran yang sah." };
  }

  const jumlah = Number(jumlahRaw);
  if (!jumlah || Number.isNaN(jumlah) || jumlah <= 0) {
    return { success: false, message: "Sila masukkan jumlah pembayaran yang sah." };
  }

  if (!namaPenuh || namaPenuh.length < 3) {
    return { success: false, message: "Sila masukkan nama penuh yang sah." };
  }

  if (!email || !EMAIL_PATTERN.test(email)) {
    return { success: false, message: "Sila masukkan alamat e-mel yang sah." };
  }

  if (!(file instanceof File) || file.size === 0) {
    return { success: false, message: "Sila muat naik resit pembayaran." };
  }

  if (file.size > MAX_RECEIPT_FILE_SIZE) {
    return { success: false, message: "Saiz resit melebihi had maksimum 5MB." };
  }

  if (!ACCEPTED_RECEIPT_MIME_TYPES.includes(file.type as (typeof ACCEPTED_RECEIPT_MIME_TYPES)[number])) {
    return { success: false, message: "Format resit tidak disokong. Gunakan JPG, PNG, WEBP atau PDF." };
  }

  if (!isSupabaseConfigured()) {
    return {
      success: true,
      referenceId: `DEMO-${Math.floor(100000 + Math.random() * 900000)}`,
      message: "Rekod disimpan (Mod pratonton tempatan sebelum pangkalan data dihubungkan).",
    };
  }

  const supabase = getAdminSupabase();
  if (!supabase) {
    return { success: false, message: "Ralat sambungan pangkalan data. Sila hubungi pihak surau." };
  }

  const path = `${randomUUID()}-${sanitizeFilename(file.name)}`;

  const { error: uploadError } = await supabase.storage
    .from(PAYMENT_RECEIPT_BUCKET)
    .upload(path, file, { contentType: file.type });

  if (uploadError) {
    return { success: false, message: uploadError.message };
  }

  const { data: record, error: insertError } = await supabase
    .from("rekod_pembayaran")
    .insert({
      jenis_pembayaran: jenisPembayaran,
      jumlah,
      nama_penuh: namaPenuh,
      email,
      resit_path: path,
      catatan,
    })
    .select("id")
    .single();

  if (insertError || !record) {
    await supabase.storage.from(PAYMENT_RECEIPT_BUCKET).remove([path]);
    return { success: false, message: insertError?.message ?? "Gagal menyimpan rekod pembayaran." };
  }

  revalidatePath("/admin/payments");
  revalidatePath("/admin");

  return { success: true, referenceId: record.id.slice(0, 8).toUpperCase() };
}
