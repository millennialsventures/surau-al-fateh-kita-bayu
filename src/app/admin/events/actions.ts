"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";

import type { EventRecord } from "@/content/events";
import { getAdminSupabase, isSupabaseConfigured } from "@/lib/supabase";
import {
  ACCEPTED_POSTER_MIME_TYPES,
  EVENT_POSTER_BUCKET,
  MAX_POSTER_FILE_SIZE,
  getEventPosterPublicUrl,
} from "@/lib/events";
import { isUserAdmin } from "../actions";

interface ActionResult {
  success: boolean;
  message?: string;
}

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

function sanitizeFilename(filename: string): string {
  return filename.replace(/[^a-zA-Z0-9.\-_]/g, "-");
}

function slugify(title: string): string {
  return (
    title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || randomUUID().slice(0, 8)
  );
}

function revalidateEventPaths() {
  revalidatePath("/admin/events");
  revalidatePath("/events");
  revalidatePath("/");
}

interface EventFormFields {
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  location: string;
}

function readFormFields(formData: FormData): EventFormFields | null {
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const startsAtLocal = String(formData.get("startsAt") ?? "").trim();
  const endsAtLocal = String(formData.get("endsAt") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();

  if (!title || !description || !startsAtLocal || !endsAtLocal || !location) {
    return null;
  }

  const startsAt = new Date(startsAtLocal).toISOString();
  const endsAt = new Date(endsAtLocal).toISOString();

  return { title, description, startsAt, endsAt, location };
}

async function uploadPosterIfPresent(
  formData: FormData,
): Promise<{ path: string | null; error?: string }> {
  const file = formData.get("poster");
  if (!(file instanceof File) || file.size === 0) {
    return { path: null };
  }

  if (file.size > MAX_POSTER_FILE_SIZE) {
    return { path: null, error: "Saiz poster melebihi had maksimum 5MB." };
  }

  if (!ACCEPTED_POSTER_MIME_TYPES.includes(file.type as (typeof ACCEPTED_POSTER_MIME_TYPES)[number])) {
    return { path: null, error: "Format poster tidak disokong. Gunakan JPG, PNG atau WEBP." };
  }

  const supabase = getAdminSupabase();
  if (!supabase) {
    return { path: null, error: "Gagal menghubungkan pangkalan data." };
  }

  const path = `${randomUUID()}-${sanitizeFilename(file.name)}`;
  const { error } = await supabase.storage.from(EVENT_POSTER_BUCKET).upload(path, file, {
    contentType: file.type,
  });

  if (error) {
    return { path: null, error: error.message };
  }

  return { path };
}

export async function fetchEventsAdmin(): Promise<{
  events: EventRecord[];
  isConfigured: boolean;
}> {
  const authenticated = await isUserAdmin();
  if (!authenticated || !isSupabaseConfigured()) {
    return { events: [], isConfigured: false };
  }

  const supabase = getAdminSupabase();
  if (!supabase) {
    return { events: [], isConfigured: false };
  }

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .order("starts_at", { ascending: false });

  if (error || !data) {
    return { events: [], isConfigured: true };
  }

  return { events: (data as EventRow[]).map(toEventRecord), isConfigured: true };
}

export async function createEventAction(formData: FormData): Promise<ActionResult> {
  const authenticated = await isUserAdmin();
  if (!authenticated) {
    return { success: false, message: "Akses tidak dibenarkan." };
  }

  const supabase = getAdminSupabase();
  if (!supabase) {
    return { success: false, message: "Gagal menghubungkan pangkalan data." };
  }

  const fields = readFormFields(formData);
  if (!fields) {
    return { success: false, message: "Sila lengkapkan semua ruangan yang diperlukan." };
  }

  if (new Date(fields.endsAt) < new Date(fields.startsAt)) {
    return { success: false, message: "Tarikh tamat mesti selepas tarikh mula." };
  }

  const { path: posterPath, error: uploadError } = await uploadPosterIfPresent(formData);
  if (uploadError) {
    return { success: false, message: uploadError };
  }

  const slug = slugify(fields.title);

  const { error: insertError } = await supabase.from("events").insert({
    slug,
    title_ms: fields.title,
    description_ms: fields.description,
    starts_at: fields.startsAt,
    ends_at: fields.endsAt,
    location: fields.location,
    poster_path: posterPath,
    is_published: false,
  });

  if (insertError) {
    if (posterPath) {
      await supabase.storage.from(EVENT_POSTER_BUCKET).remove([posterPath]);
    }
    if (insertError.code === "23505") {
      return { success: false, message: "Aktiviti dengan tajuk serupa sudah wujud. Sila ubah sedikit tajuk." };
    }
    return { success: false, message: insertError.message };
  }

  revalidateEventPaths();
  return { success: true };
}

export async function updateEventAction(id: string, formData: FormData): Promise<ActionResult> {
  const authenticated = await isUserAdmin();
  if (!authenticated) {
    return { success: false, message: "Akses tidak dibenarkan." };
  }

  const supabase = getAdminSupabase();
  if (!supabase) {
    return { success: false, message: "Gagal menghubungkan pangkalan data." };
  }

  const fields = readFormFields(formData);
  if (!fields) {
    return { success: false, message: "Sila lengkapkan semua ruangan yang diperlukan." };
  }

  if (new Date(fields.endsAt) < new Date(fields.startsAt)) {
    return { success: false, message: "Tarikh tamat mesti selepas tarikh mula." };
  }

  const { data: existing } = await supabase
    .from("events")
    .select("poster_path")
    .eq("id", id)
    .maybeSingle();

  const { path: newPosterPath, error: uploadError } = await uploadPosterIfPresent(formData);
  if (uploadError) {
    return { success: false, message: uploadError };
  }

  const removePoster = String(formData.get("removePoster") ?? "") === "true";
  const nextPosterPath = newPosterPath ?? (removePoster ? null : existing?.poster_path ?? null);

  const { error: updateError } = await supabase
    .from("events")
    .update({
      title_ms: fields.title,
      description_ms: fields.description,
      starts_at: fields.startsAt,
      ends_at: fields.endsAt,
      location: fields.location,
      poster_path: nextPosterPath,
    })
    .eq("id", id);

  if (updateError) {
    if (newPosterPath) {
      await supabase.storage.from(EVENT_POSTER_BUCKET).remove([newPosterPath]);
    }
    return { success: false, message: updateError.message };
  }

  const oldPosterPath = existing?.poster_path ?? null;
  if (oldPosterPath && oldPosterPath !== nextPosterPath) {
    await supabase.storage.from(EVENT_POSTER_BUCKET).remove([oldPosterPath]);
  }

  revalidateEventPaths();
  return { success: true };
}

export async function togglePublishedAction(id: string, isPublished: boolean): Promise<ActionResult> {
  const authenticated = await isUserAdmin();
  if (!authenticated) {
    return { success: false, message: "Akses tidak dibenarkan." };
  }

  const supabase = getAdminSupabase();
  if (!supabase) {
    return { success: false, message: "Gagal menghubungkan pangkalan data." };
  }

  const { error } = await supabase.from("events").update({ is_published: isPublished }).eq("id", id);

  if (error) {
    return { success: false, message: error.message };
  }

  revalidateEventPaths();
  return { success: true };
}

export async function deleteEventAction(id: string): Promise<ActionResult> {
  const authenticated = await isUserAdmin();
  if (!authenticated) {
    return { success: false, message: "Akses tidak dibenarkan." };
  }

  const supabase = getAdminSupabase();
  if (!supabase) {
    return { success: false, message: "Gagal menghubungkan pangkalan data." };
  }

  const { data: row } = await supabase
    .from("events")
    .select("poster_path")
    .eq("id", id)
    .maybeSingle();

  if (row?.poster_path) {
    await supabase.storage.from(EVENT_POSTER_BUCKET).remove([row.poster_path]);
  }

  const { error } = await supabase.from("events").delete().eq("id", id);

  if (error) {
    return { success: false, message: error.message };
  }

  revalidateEventPaths();
  return { success: true };
}
