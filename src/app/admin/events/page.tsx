import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Container } from "@/components/container";
import { Section } from "@/components/section";
import { isUserAdmin } from "../actions";
import { fetchEventsAdmin } from "./actions";
import { EventsManager } from "./events-manager";

export const metadata: Metadata = {
  title: "Aktiviti — Panel Pentadbir",
  description: "Pengurusan aktiviti dan penerbitan laman awam Surau Al-Fateh Kita Bayu Cybersouth.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminEventsPage() {
  const authenticated = await isUserAdmin();
  if (!authenticated) {
    redirect("/admin");
  }

  const { events, isConfigured } = await fetchEventsAdmin();

  return (
    <Section tone="sand" spacing="lg">
      <Container>
        <EventsManager initialEvents={events} isConfigured={isConfigured} />
      </Container>
    </Section>
  );
}
