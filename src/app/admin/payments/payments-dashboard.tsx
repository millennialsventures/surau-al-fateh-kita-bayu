"use client";

import { useState, useTransition } from "react";

import { Icon } from "@/components/icon";
import { PAYMENT_TYPES, getPaymentTypeLabel, type PaymentRecord, type PaymentType } from "@/lib/payments";
import { deletePaymentRecordAction, getReceiptSignedUrlAction } from "./actions";

interface PaymentsDashboardProps {
  initialRecords: PaymentRecord[];
  isConfigured: boolean;
}

const RM_FORMATTER = new Intl.NumberFormat("ms-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function formatRm(value: number): string {
  return `RM ${RM_FORMATTER.format(value)}`;
}

export function PaymentsDashboard({ initialRecords, isConfigured }: PaymentsDashboardProps) {
  const [records, setRecords] = useState(initialRecords);
  const [activeTab, setActiveTab] = useState<"semua" | PaymentType>("semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [prevInitialRecords, setPrevInitialRecords] = useState(initialRecords);
  if (initialRecords !== prevInitialRecords) {
    setPrevInitialRecords(initialRecords);
    setRecords(initialRecords);
  }

  if (!isConfigured) {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-800">
        Ciri Rekod Pembayaran memerlukan sambungan Supabase. Sila konfigurasikan{" "}
        <code className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
        <code className="font-mono text-xs">SUPABASE_SERVICE_ROLE_KEY</code>{" "}
        untuk mengurus rekod pembayaran.
      </div>
    );
  }

  const totalAllTime = records.reduce((sum, r) => sum + Number(r.jumlah), 0);
  const now = new Date();
  const recordsThisMonth = records.filter((r) => {
    const createdAt = new Date(r.created_at);
    return createdAt.getFullYear() === now.getFullYear() && createdAt.getMonth() === now.getMonth();
  });
  const totalThisMonth = recordsThisMonth.reduce((sum, r) => sum + Number(r.jumlah), 0);

  const filteredRecords = records.filter((r) => {
    const matchesTab = activeTab === "semua" || r.jenis_pembayaran === activeTab;
    const q = searchQuery.toLowerCase().trim();
    const matchesQuery =
      !q || r.nama_penuh.toLowerCase().includes(q) || r.email.toLowerCase().includes(q);
    return matchesTab && matchesQuery;
  });

  function handleViewReceipt(path: string) {
    setReceiptError(null);
    startTransition(async () => {
      const res = await getReceiptSignedUrlAction(path);
      if (!res.url) {
        setReceiptError(res.message ?? "Gagal menjana pautan resit.");
        return;
      }
      window.open(res.url, "_blank", "noopener,noreferrer");
    });
  }

  function handleDelete(id: string) {
    setConfirmDeleteId(null);
    setRecords((prev) => prev.filter((r) => r.id !== id));
    startTransition(async () => {
      await deletePaymentRecordAction(id);
    });
  }

  function handleExportCsv() {
    const headers = ["ID", "Tarikh", "Nama Penuh", "Emel", "Jenis Pembayaran", "Jumlah RM", "Catatan"];

    const rows = filteredRecords.map((r) => [
      `"${r.id}"`,
      `"${new Date(r.created_at).toLocaleDateString("ms-MY")}"`,
      `"${r.nama_penuh.replace(/"/g, '""')}"`,
      `"${r.email}"`,
      `"${getPaymentTypeLabel(r.jenis_pembayaran)}"`,
      `"${Number(r.jumlah).toFixed(2)}"`,
      `"${(r.catatan ?? "-").replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8,﻿" +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `rekod-pembayaran-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-hairline pb-6">
        <h1 className="font-display text-2xl font-bold text-forest">Rekod Pembayaran</h1>
        <p className="mt-1 text-xs sm:text-sm text-ink-soft">
          Senarai rekod infak, korban, yuran dan sumbangan lain yang dihantar oleh jemaah.
        </p>
      </div>

      {/* Kad Statistik Ringkas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-hairline bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink-soft uppercase tracking-wider">
              Jumlah Keseluruhan
            </span>
            <span className="size-8 rounded-lg bg-brand-50 text-forest flex items-center justify-center">
              <Icon name="wallet" size={16} />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-forest">{formatRm(totalAllTime)}</p>
        </div>

        <div className="rounded-2xl border border-hairline bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
              Bulan Ini
            </span>
            <span className="size-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Icon name="hand-coins" size={16} />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-emerald-700">{formatRm(totalThisMonth)}</p>
        </div>

        <div className="rounded-2xl border border-hairline bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink-soft uppercase tracking-wider">
              Rekod Bulan Ini
            </span>
            <span className="size-8 rounded-lg bg-brand-50 text-forest flex items-center justify-center">
              <Icon name="clipboard-list" size={16} />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-forest">{recordsThisMonth.length}</p>
        </div>

        <div className="rounded-2xl border border-hairline bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink-soft uppercase tracking-wider">
              Jumlah Rekod
            </span>
            <span className="size-8 rounded-lg bg-brand-50 text-forest flex items-center justify-center">
              <Icon name="users" size={16} />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-forest">{records.length}</p>
        </div>
      </div>

      {receiptError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
          {receiptError}
        </div>
      ) : null}

      {/* Bar Carian & Tab Penapis */}
      <div className="rounded-2xl border border-hairline bg-white p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto">
          {[{ id: "semua" as const, label: "Semua" }, ...PAYMENT_TYPES.map((t) => ({ id: t.value, label: t.label }))].map(
            (tab) => {
              const count = tab.id === "semua" ? records.length : records.filter((r) => r.jenis_pembayaran === tab.id).length;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? "bg-forest text-white shadow-xs"
                      : "bg-mist text-ink hover:bg-hairline"
                  }`}
                >
                  {tab.label} ({count})
                </button>
              );
            },
          )}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <input
            type="text"
            placeholder="Cari nama / e-mel..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full md:w-64 rounded-xl border border-hairline bg-white px-3.5 py-1.5 text-xs text-ink placeholder:text-ink-soft/50 focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
          />

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-forest/30 bg-white px-3.5 py-1.5 text-xs font-bold text-forest hover:bg-brand-50 transition-colors shrink-0"
          >
            <Icon name="download" size={14} />
            <span className="hidden sm:inline">Eksport CSV</span>
          </button>
        </div>
      </div>

      {/* Jadual Rekod */}
      <div className="rounded-2xl border border-hairline bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-ink">
            <thead className="bg-sand border-b border-hairline text-ink-soft uppercase font-bold text-[0.7rem] tracking-wider">
              <tr>
                <th className="py-3 px-4">Tarikh</th>
                <th className="py-3 px-4">Nama &amp; Emel</th>
                <th className="py-3 px-4">Jenis</th>
                <th className="py-3 px-4 text-right">Jumlah</th>
                <th className="py-3 px-4">Resit</th>
                <th className="py-3 px-4 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-ink-soft">
                    Tiada rekod pembayaran yang sepadan dengan carian ini.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((item) => (
                  <tr key={item.id} className="hover:bg-brand-50/40 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      {new Date(item.created_at).toLocaleDateString("ms-MY")}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-forest">{item.nama_penuh}</div>
                      <div className="text-[0.7rem] text-ink-soft">{item.email}</div>
                      {item.catatan ? (
                        <div className="text-[0.65rem] text-ink-soft/75">{item.catatan}</div>
                      ) : null}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block rounded-full bg-brand-50 px-2.5 py-0.5 text-[0.7rem] font-bold text-forest border border-brand-200/60">
                        {getPaymentTypeLabel(item.jenis_pembayaran)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap font-bold text-forest">
                      {formatRm(Number(item.jumlah))}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleViewReceipt(item.resit_path)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-white px-2.5 py-1 text-xs font-semibold text-ink hover:bg-mist transition-colors disabled:opacity-50"
                      >
                        <Icon name="eye" size={14} />
                        <span>Lihat</span>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {confirmDeleteId === item.id ? (
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-red-700"
                          >
                            Ya, Padam
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-hairline px-2.5 py-1 text-xs font-semibold text-ink-soft hover:bg-mist"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          aria-label="Padam rekod"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="inline-flex size-8 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                        >
                          <Icon name="trash" size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
