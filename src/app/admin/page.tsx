import type { Metadata } from "next";

import { Container } from "@/components/container";
import { Section } from "@/components/section";
import { fetchKariahRegistrations, isUserAdmin } from "./actions";
import { AdminDashboard } from "./admin-dashboard";
import { PaymentSummaryCard } from "./payment-summary-card";
import { fetchPaymentSummary } from "./payments/actions";

export const metadata: Metadata = {
  title: "Panel Pentadbir",
  description: "Panel pengurusan dalaman Surau Al-Fateh Kita Bayu Cybersouth.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authenticated = await isUserAdmin();
  const { records, isDemoMode } = authenticated
    ? await fetchKariahRegistrations()
    : { records: [], isDemoMode: false };
  const paymentSummary = authenticated ? await fetchPaymentSummary() : null;

  return (
    <Section tone="sand" spacing="lg">
      <Container>
        <div className="space-y-6">
          {authenticated ? <PaymentSummaryCard summary={paymentSummary} /> : null}
          <AdminDashboard
            initialAuthenticated={authenticated}
            initialRecords={records}
            isDemoMode={isDemoMode}
          />
        </div>
      </Container>
    </Section>
  );
}
