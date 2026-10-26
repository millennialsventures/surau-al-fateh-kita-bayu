"use server";

import { revalidatePath } from "next/cache";

import { getAdminSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { PAYMENT_RECEIPT_BUCKET, type PaymentRecord } from "@/lib/payments";
import { isUserAdmin } from "../actions";

interface ActionResult {
  success: boolean;
  message?: string;
}

export interface PaymentSummary {
  totalAllTime: number;
  totalThisMonth: number;
  countThisMonth: number;
  countAllTime: number;
}

function revalidatePaymentPaths() {
  revalidatePath("/admin/payments");
  revalidatePath("/admin");
}

export async function fetchPaymentRecords(): Promise<{
  records: PaymentRecord[];
  isConfigured: boolean;
}> {
  const authenticated = await isUserAdmin();
  if (!authenticated || !isSupabaseConfigured()) {
    return { records: [], isConfigured: false };
  }

  const supabase = getAdminSupabase();
  if (!supabase) {
    return { records: [], isConfigured: false };
  }

  const { data, error } = await supabase
    .from("rekod_pembayaran")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !data) {
    return { records: [], isConfigured: true };
  }

  return { records: data as PaymentRecord[], isConfigured: true };
}

export async function fetchPaymentSummary(): Promise<PaymentSummary | null> {
  const { records, isConfigured } = await fetchPaymentRecords();
  if (!isConfigured) return null;

  const now = new Date();
  const thisMonthRecords = records.filter((r) => {
    const createdAt = new Date(r.created_at);
    return createdAt.getFullYear() === now.getFullYear() && createdAt.getMonth() === now.getMonth();
  });

  return {
    totalAllTime: records.reduce((sum, r) => sum + Number(r.jumlah), 0),
    totalThisMonth: thisMonthRecords.reduce((sum, r) => sum + Number(r.jumlah), 0),
    countThisMonth: thisMonthRecords.length,
    countAllTime: records.length,
  };
}

export async function getReceiptSignedUrlAction(path: string): Promise<{
  url: string | null;
  message?: string;
}> {
  const authenticated = await isUserAdmin();
  if (!authenticated) {
    return { url: null, message: "Akses tidak dibenarkan." };
  }

  const supabase = getAdminSupabase();
  if (!supabase) {
    return { url: null, message: "Gagal menghubungkan pangkalan data." };
  }

  const { data, error } = await supabase.storage
    .from(PAYMENT_RECEIPT_BUCKET)
    .createSignedUrl(path, 300);

  if (error || !data) {
    return { url: null, message: error?.message ?? "Gagal menjana pautan resit." };
  }

  return { url: data.signedUrl };
}

export async function deletePaymentRecordAction(id: string): Promise<ActionResult> {
  const authenticated = await isUserAdmin();
  if (!authenticated) {
    return { success: false, message: "Akses tidak dibenarkan." };
  }

  const supabase = getAdminSupabase();
  if (!supabase) {
    return { success: false, message: "Gagal menghubungkan pangkalan data." };
  }

  const { data: row } = await supabase
    .from("rekod_pembayaran")
    .select("resit_path")
    .eq("id", id)
    .maybeSingle();

  if (row?.resit_path) {
    await supabase.storage.from(PAYMENT_RECEIPT_BUCKET).remove([row.resit_path]);
  }

  const { error } = await supabase.from("rekod_pembayaran").delete().eq("id", id);

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePaymentPaths();
  return { success: true };
}
