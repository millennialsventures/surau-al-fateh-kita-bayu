-- Migrasi 0006: Jadual Aktiviti (events) + Storage bucket poster

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title_ms text not null,
  description_ms text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  location text not null,
  poster_path text,
  is_published boolean not null default false,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now()),
  constraint events_ends_after_starts check (ends_at >= starts_at)
);

create index if not exists events_starts_at_idx on public.events (starts_at);
create index if not exists events_is_published_idx on public.events (is_published);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := timezone('utc'::text, now());
  return new;
end;
$$;

drop trigger if exists events_set_updated_at on public.events;
create trigger events_set_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

alter table public.events enable row level security;

-- Pelawat awam hanya boleh membaca aktiviti yang sudah diterbitkan; tiada kebenaran tulis untuk anon.
create policy "events_published_read_only"
  on public.events
  for select
  to anon, authenticated
  using (is_published = true);

-- Bucket Storage untuk poster aktiviti (public — imej pemasaran awam, tiada keperluan signed URL)
insert into storage.buckets (id, name, public)
values ('event-posters', 'event-posters', true)
on conflict (id) do nothing;

-- Benarkan baca awam bagi objek dalam bucket ini sahaja; tulis/padam hanya melalui service_role.
create policy "event_posters_select_public"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'event-posters');
