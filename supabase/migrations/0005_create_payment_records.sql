-- Migrasi 0005: Jadual Rekod Pembayaran (infak/korban/yuran/program) + Storage bucket resit

create table if not exists public.rekod_pembayaran (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default timezone('utc'::text, now()),
  jenis_pembayaran text not null,
  jumlah numeric(10, 2) not null,
  nama_penuh text not null,
  email text not null,
  resit_path text not null,
  catatan text,
  constraint jumlah_positif check (jumlah > 0),
  constraint jenis_pembayaran_check check (
    jenis_pembayaran in (
      'infak_umum',
      'infak_ramadhan',
      'korban',
      'yuran_kariah',
      'program_acara',
      'lain_lain'
    )
  )
);

create index if not exists rekod_pembayaran_created_at_desc_idx on public.rekod_pembayaran (created_at desc);
create index if not exists rekod_pembayaran_jenis_idx on public.rekod_pembayaran (jenis_pembayaran);

-- Kawalan Keselamatan Peringkat Baris (RLS)
alter table public.rekod_pembayaran enable row level security;

-- Pembayar awam / anon hanya dibenarkan membuat INSERT (rekod pembayaran sendiri)
create policy "rekod_pembayaran_insert_public"
  on public.rekod_pembayaran
  for insert
  to anon, authenticated
  with check (true);

-- Tiada kebenaran SELECT / UPDATE / DELETE untuk kunci anon — resit mengandungi
-- maklumat peribadi/kewangan. Pengurusan data hanya dari pelayan (service_role).

-- Bucket Storage untuk resit pembayaran (PRIVATE — tidak seperti hero-banners,
-- resit mengandungi maklumat peribadi/kewangan dan mesti diakses melalui signed URL).
insert into storage.buckets (id, name, public)
values ('resit-pembayaran', 'resit-pembayaran', false)
on conflict (id) do nothing;

-- Tiada polisi SELECT/INSERT awam untuk objek dalam bucket ini — semua akses
-- (muat naik oleh pembayar, muat turun oleh admin) dilakukan melalui service_role.
