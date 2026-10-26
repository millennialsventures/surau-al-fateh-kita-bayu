import Link from "next/link";

import { Icon } from "@/components/icon";
import type { PaymentSummary } from "./payments/actions";

const RM_FORMATTER = new Intl.NumberFormat("ms-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function formatRm(value: number): string {
  return `RM ${RM_FORMATTER.format(value)}`;
}

interface PaymentSummaryCardProps {
  summary: PaymentSummary | null;
}

export function PaymentSummaryCard({ summary }: PaymentSummaryCardProps) {
  if (!summary) return null;

  return (
    <div className="rounded-2xl border border-hairline bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-bold text-forest">Rekod Pembayaran</h2>
        <Link
          href="/admin/payments"
          className="inline-flex items-center gap-1 text-xs font-bold text-forest hover:underline"
        >
          <span>Lihat Semua</span>
          <Icon name="arrow-right" size={12} />
        </Link>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 sm:gap-4">
        <div>
          <span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-forest">
            <Icon name="wallet" size={16} />
          </span>
          <p className="mt-2 text-[0.65rem] font-bold text-ink-soft uppercase tracking-wider">
            Keseluruhan
          </p>
          <p className="font-display text-lg font-extrabold text-forest">
            {formatRm(summary.totalAllTime)}
          </p>
        </div>

        <div>
          <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <Icon name="hand-coins" size={16} />
          </span>
          <p className="mt-2 text-[0.65rem] font-bold text-ink-soft uppercase tracking-wider">
            Bulan Ini
          </p>
          <p className="font-display text-lg font-extrabold text-emerald-700">
            {formatRm(summary.totalThisMonth)}
          </p>
        </div>

        <div>
          <span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-forest">
            <Icon name="clipboard-list" size={16} />
          </span>
          <p className="mt-2 text-[0.65rem] font-bold text-ink-soft uppercase tracking-wider">
            Rekod Bulan Ini
          </p>
          <p className="font-display text-lg font-extrabold text-forest">{summary.countThisMonth}</p>
        </div>
      </div>
    </div>
  );
}
