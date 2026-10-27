/**
 * Shared shape for an aktiviti/event, backed by the `public.events` table
 * (see `supabase/migrations/0006_create_events.sql`). Admin CRUD lives in
 * `src/app/admin/events/`; public reads go through `src/lib/events.ts`.
 */
export type EventRecord = {
  id: string;
  slug: string;
  title_ms: string;
  description_ms: string;
  /** ISO 8601 with timezone offset. */
  starts_at: string;
  ends_at: string;
  location: string;
  /** Resolved public URL, null until a poster is uploaded. */
  poster_url: string | null;
  is_published: boolean;
};
