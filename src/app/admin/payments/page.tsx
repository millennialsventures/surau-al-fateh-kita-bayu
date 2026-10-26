import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Container } from "@/components/container";
import { Section } from "@/components/section";
import { isUserAdmin } from "../actions";
import { fetchPaymentRecords } from "./actions";
import { PaymentsDashboard } from "./payments-dashboard";

export const metadata: Metadata = {
  title: "Rekod Pembayaran — Panel Pentadbir",
  description: "Pengurusan rekod pembayaran/infak Surau Al-Fateh Kita Bayu Cybersouth.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const authenticated = await isUserAdmin();
  if (!authenticated) {
    redirect("/admin");
  }

  const { records, isConfigured } = await fetchPaymentRecords();

  return (
    <Section tone="sand" spacing="lg">
      <Container>
        <PaymentsDashboard initialRecords={records} isConfigured={isConfigured} />
      </Container>
    </Section>
  );
}
