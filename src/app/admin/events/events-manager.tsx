"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import type { EventRecord } from "@/content/events";
import { Icon } from "@/components/icon";
import { ACCEPTED_POSTER_MIME_TYPES, MAX_POSTER_FILE_SIZE } from "@/lib/events";
import {
  createEventAction,
  deleteEventAction,
  togglePublishedAction,
  updateEventAction,
} from "./actions";

interface EventsManagerProps {
  initialEvents: EventRecord[];
  isConfigured: boolean;
}

const listFormatter = new Intl.DateTimeFormat("ms-MY", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Kuala_Lumpur",
});

function toDatetimeLocalValue(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const emptyFormValues = {
  title: "",
  description: "",
  startsAt: "",
  endsAt: "",
  location: "",
};

export function EventsManager({ initialEvents, isConfigured }: EventsManagerProps) {
  const router = useRouter();
  const [events, setEvents] = useState(initialEvents);
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formValues, setFormValues] = useState(emptyFormValues);
  const [removePoster, setRemovePoster] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const [prevInitialEvents, setPrevInitialEvents] = useState(initialEvents);
  if (initialEvents !== prevInitialEvents) {
    setPrevInitialEvents(initialEvents);
    setEvents(initialEvents);
  }

  const editingEvent = editingId ? events.find((e) => e.id === editingId) ?? null : null;

  function resetForm() {
    setEditingId(null);
    setFormValues(emptyFormValues);
    setFormError(null);
    setPreviewUrl(null);
    setRemovePoster(false);
    formRef.current?.reset();
  }

  function startEdit(event: EventRecord) {
    setEditingId(event.id);
    setFormValues({
      title: event.title_ms,
      description: event.description_ms,
      startsAt: toDatetimeLocalValue(event.starts_at),
      endsAt: toDatetimeLocalValue(event.ends_at),
      location: event.location,
    });
    setFormError(null);
    setPreviewUrl(null);
    setRemovePoster(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setFormError(null);
    setPreviewUrl(null);

    if (!file) return;

    if (file.size > MAX_POSTER_FILE_SIZE) {
      setFormError("Saiz poster melebihi had maksimum 5MB.");
      e.target.value = "";
      return;
    }

    if (
      !ACCEPTED_POSTER_MIME_TYPES.includes(
        file.type as (typeof ACCEPTED_POSTER_MIME_TYPES)[number],
      )
    ) {
      setFormError("Format poster tidak disokong. Gunakan JPG, PNG atau WEBP.");
      e.target.value = "";
      return;
    }

    setPreviewUrl(URL.createObjectURL(file));
    setRemovePoster(false);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const formData = new FormData(e.currentTarget);
    if (removePoster) {
      formData.set("removePoster", "true");
    }

    startTransition(async () => {
      const res = editingId
        ? await updateEventAction(editingId, formData)
        : await createEventAction(formData);

      if (!res.success) {
        setFormError(res.message ?? "Gagal menyimpan aktiviti.");
        return;
      }
      resetForm();
      router.refresh();
    });
  }

  function handleTogglePublished(id: string, isPublished: boolean) {
    setEvents((prev) =>
      prev.map((e) => (e.id === id ? { ...e, is_published: isPublished } : e)),
    );
    startTransition(async () => {
      const res = await togglePublishedAction(id, isPublished);
      if (!res.success) {
        router.refresh();
      }
    });
  }

  function handleDelete(id: string) {
    setConfirmDeleteId(null);
    if (editingId === id) resetForm();
    startTransition(async () => {
      await deleteEventAction(id);
      router.refresh();
    });
  }

  if (!isConfigured) {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-800">
        Ciri Aktiviti memerlukan sambungan Supabase. Sila konfigurasikan{" "}
        <code className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
        <code className="font-mono text-xs">SUPABASE_SERVICE_ROLE_KEY</code>{" "}
        untuk mengurus aktiviti.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-hairline pb-6">
        <h1 className="font-display text-2xl font-bold text-forest">
          Pengurusan Aktiviti
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-ink-soft">
          Cipta, kemas kini, terbitkan dan padam aktiviti yang dipaparkan di
          laman awam.
        </p>
      </div>

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-hairline bg-white p-5 shadow-xs"
      >
        <h2 className="font-display text-base font-bold text-forest">
          {editingId ? "Kemas Kini Aktiviti" : "Tambah Aktiviti Baharu"}
        </h2>

        <div>
          <label
            htmlFor="event_title"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-forest"
          >
            Tajuk
          </label>
          <input
            id="event_title"
            name="title"
            type="text"
            required
            value={formValues.title}
            onChange={(e) => setFormValues((v) => ({ ...v, title: e.target.value }))}
            placeholder="Contoh: Majlis Ilmah: Keutamaan Akhlak"
            className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
          />
        </div>

        <div>
          <label
            htmlFor="event_description"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-forest"
          >
            Perihalan
          </label>
          <textarea
            id="event_description"
            name="description"
            required
            rows={3}
            value={formValues.description}
            onChange={(e) => setFormValues((v) => ({ ...v, description: e.target.value }))}
            placeholder="Perihalan ringkas aktiviti"
            className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="event_starts_at"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-forest"
            >
              Mula
            </label>
            <input
              id="event_starts_at"
              name="startsAt"
              type="datetime-local"
              required
              value={formValues.startsAt}
              onChange={(e) => setFormValues((v) => ({ ...v, startsAt: e.target.value }))}
              className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
            />
          </div>
          <div>
            <label
              htmlFor="event_ends_at"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-forest"
            >
              Tamat
            </label>
            <input
              id="event_ends_at"
              name="endsAt"
              type="datetime-local"
              required
              value={formValues.endsAt}
              onChange={(e) => setFormValues((v) => ({ ...v, endsAt: e.target.value }))}
              className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="event_location"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-forest"
          >
            Lokasi
          </label>
          <input
            id="event_location"
            name="location"
            type="text"
            required
            value={formValues.location}
            onChange={(e) => setFormValues((v) => ({ ...v, location: e.target.value }))}
            placeholder="Contoh: Dewan Surau Al-Fateh KITA"
            className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="event_poster"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-forest"
            >
              Poster (Pilihan)
            </label>
            <input
              ref={fileInputRef}
              id="event_poster"
              name="poster"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="block w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-xs text-ink file:mr-3 file:rounded-full file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-forest"
            />
            <p className="mt-1.5 text-[0.7rem] text-ink-soft">
              Format JPG/PNG/WEBP, maksimum 5MB.
            </p>
            {editingEvent?.poster_url && !previewUrl ? (
              <label className="mt-2 flex items-center gap-2 text-xs text-ink-soft">
                <input
                  type="checkbox"
                  checked={removePoster}
                  onChange={(e) => setRemovePoster(e.target.checked)}
                />
                Buang poster sedia ada
              </label>
            ) : null}
          </div>

          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-hairline bg-sand">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt="Pratonton poster" className="size-full object-cover" />
            ) : editingEvent?.poster_url && !removePoster ? (
              <Image
                src={editingEvent.poster_url}
                alt="Poster semasa"
                fill
                sizes="400px"
                className="object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center text-ink-soft/60">
                <Icon name="image" size={28} />
              </div>
            )}
          </div>
        </div>

        {formError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
            {formError}
          </div>
        ) : null}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-forest-600 disabled:opacity-50"
          >
            <Icon name={editingId ? "check" : "upload"} size={16} />
            {isPending ? "Menyimpan..." : editingId ? "Kemas Kini Aktiviti" : "Tambah Aktiviti"}
          </button>
          {editingId ? (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl border border-hairline px-4 py-2.5 text-sm font-semibold text-ink-soft hover:bg-mist"
            >
              Batal
            </button>
          ) : null}
        </div>
      </form>

      <div className="space-y-3">
        <h2 className="font-display text-base font-bold text-forest">
          Senarai Aktiviti ({events.length})
        </h2>

        {events.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-hairline bg-white p-8 text-center text-sm text-ink-soft">
            Tiada aktiviti lagi. Tambah aktiviti pertama anda di atas.
          </div>
        ) : (
          <ul className="space-y-3">
            {events.map((event) => (
              <li
                key={event.id}
                className="flex flex-col gap-4 rounded-2xl border border-hairline bg-white p-4 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-sand sm:w-48">
                  {event.poster_url ? (
                    <Image
                      src={event.poster_url}
                      alt={event.title_ms}
                      fill
                      sizes="192px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center text-ink-soft/60">
                      <Icon name="calendar" size={24} />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-forest">{event.title_ms}</p>
                  <p className="truncate text-xs text-ink-soft">
                    {listFormatter.format(new Date(event.starts_at))} &middot; {event.location}
                  </p>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={event.is_published}
                    onClick={() => handleTogglePublished(event.id, !event.is_published)}
                    className={`mt-2 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                      event.is_published
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-300"
                        : "bg-mist text-ink-soft border border-hairline"
                    }`}
                  >
                    <span
                      className={`size-2 rounded-full ${event.is_published ? "bg-emerald-600" : "bg-ink-soft/40"}`}
                    />
                    {event.is_published ? "Diterbitkan" : "Draf"}
                  </button>
                </div>

                <div className="flex items-center gap-1.5 self-end sm:self-center">
                  <button
                    type="button"
                    aria-label="Edit aktiviti"
                    onClick={() => startEdit(event)}
                    className="flex size-8 items-center justify-center rounded-lg border border-hairline text-ink hover:bg-mist"
                  >
                    <Icon name="pencil" size={16} />
                  </button>

                  {confirmDeleteId === event.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDelete(event.id)}
                        className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                      >
                        Ya, Padam
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-hairline px-2.5 py-1.5 text-xs font-semibold text-ink-soft hover:bg-mist"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label="Padam aktiviti"
                      onClick={() => setConfirmDeleteId(event.id)}
                      className="flex size-8 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
