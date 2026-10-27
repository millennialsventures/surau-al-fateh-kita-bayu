-- Data contoh aktiviti untuk pembangunan/staging tempatan.
-- Selamat dijalankan semula (idempoten melalui on conflict).

insert into public.events
  (slug, title_ms, description_ms, starts_at, ends_at, location, poster_path, is_published)
values
  (
    'majlis-ilmah-pertama',
    'Majlis Ilmah: Keutamaan Akhlak',
    'Sesi pengajian bersama ustaz yang membincangkan akhlak Muslim harian dan cara mewujudkannya dalam kehidupan seharian.',
    '2026-10-16T20:30:00+08:00',
    '2026-10-16T22:00:00+08:00',
    'Dewan Surau Al-Fateh KITA',
    null,
    true
  ),
  (
    'gotong-royong-kampung',
    'Gotong-Royong Kampung',
    'Membersihkan persekitaran surau dan Taman Bayu bersama-sama. Semua yang ingin menyertai dialu-alukan.',
    '2026-11-07T07:30:00+08:00',
    '2026-11-07T11:00:00+08:00',
    'Kawasan Bayu Cybersouth',
    null,
    true
  ),
  (
    'karnival-ramadan',
    'Program Karnival Ramadan',
    'Rangkaian program sepanjang bulan Ramadan termasuk majlis taklim, solat terawih dan bakti sosial. Tarikh terperinci akan diumumkan.',
    '2027-02-01T08:00:00+08:00',
    '2027-03-01T22:00:00+08:00',
    'Surau Al-Fateh KITA',
    null,
    true
  ),
  -- Draf: sengaja tidak dipaparkan di laman awam.
  (
    'perbincangan-dalaman',
    'Perbincangan Dalaman',
    'Draf dalaman. Belum dibenarkan untuk diterbitkan.',
    '2027-04-01T20:30:00+08:00',
    '2027-04-01T22:00:00+08:00',
    'Surau Al-Fateh KITA',
    null,
    false
  )
on conflict (slug) do nothing;
