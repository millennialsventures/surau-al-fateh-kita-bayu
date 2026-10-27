import type { EventRecord } from "@/content/events";

import { getPublicSupabase, isSupabaseConfigured } from "@/lib/supabase";

export const EVENT_POSTER_BUCKET = "event-posters";
export const MAX_POSTER_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
export const ACCEPTED_POSTER_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

const EVENT_COLUMNS =
  "id, slug, title_ms, description_ms, starts_at, ends_at, location, poster_path, is_published";

interface EventRow {
  id: string;
  slug: string;
  title_ms: string;
  description_ms: string;
  starts_at: string;
  ends_at: string;
  location: string;
  poster_path: string | null;
  is_published: boolean;
}

export function getEventPosterPublicUrl(posterPath: string): string | null {
  const supabase = getPublicSupabase();
  if (!supabase) return null;
  return supabase.storage.from(EVENT_POSTER_BUCKET).getPublicUrl(posterPath).data.publicUrl;
}

function toEventRecord(row: EventRow): EventRecord {
  return {
    id: row.id,
    slug: row.slug,
    title_ms: row.title_ms,
    description_ms: row.description_ms,
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    location: row.location,
    poster_url: row.poster_path ? getEventPosterPublicUrl(row.poster_path) : null,
    is_published: row.is_published,
  };
}

export async function fetchPublishedEvents(): Promise<EventRecord[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = getPublicSupabase();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("events")
    .select(EVENT_COLUMNS)
    .eq("is_published", true)
    .order("starts_at", { ascending: true });

  if (error || !data) return [];
  return (data as EventRow[]).map(toEventRecord);
}

export async function fetchUpcomingPublishedEvents(limit: number): Promise<EventRecord[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = getPublicSupabase();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("events")
    .select(EVENT_COLUMNS)
    .eq("is_published", true)
    .gte("starts_at", new Date().toISOString())
    .order("starts_at", { ascending: true })
    .limit(limit);

  if (error || !data) return [];
  return (data as EventRow[]).map(toEventRecord);
}
