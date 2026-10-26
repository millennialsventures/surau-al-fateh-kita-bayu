export const PAYMENT_RECEIPT_BUCKET = "resit-pembayaran";
export const MAX_RECEIPT_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
export const ACCEPTED_RECEIPT_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export const PAYMENT_TYPES = [
  { value: "infak_umum", label: "Infak Umum" },
  { value: "infak_ramadhan", label: "Infak Ramadhan" },
  { value: "korban", label: "Korban / Qurban" },
  { value: "yuran_kariah", label: "Yuran Kariah" },
  { value: "program_acara", label: "Program / Acara" },
  { value: "lain_lain", label: "Lain-lain" },
] as const;

export type PaymentType = (typeof PAYMENT_TYPES)[number]["value"];

export function getPaymentTypeLabel(value: string): string {
  return PAYMENT_TYPES.find((type) => type.value === value)?.label ?? value;
}

export interface PaymentRecord {
  id: string;
  created_at: string;
  jenis_pembayaran: PaymentType;
  jumlah: number;
  nama_penuh: string;
  email: string;
  resit_path: string;
  catatan: string | null;
}
