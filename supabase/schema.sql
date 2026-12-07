-- ============================================================================
-- SKEMA DATABASE BUKU AGENDA SURAT MASUK & KELUAR KKN
-- Kelompok 26 — Desa Lengkongjaya, Kecamatan Cigalontang
-- Universitas Siliwangi Tahun 2026
--
-- Cara pakai:
-- 1. Buka Dashboard Supabase -> SQL Editor -> New Query
-- 2. Tempel seluruh isi file ini, lalu klik Run
-- 3. Tambahkan akun Sekretaris 1 & Sekretaris 2 di Authentication -> Users
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Pengaturan Identitas Buku Agenda KKN
create table if not exists public.pengaturan_kkn (
  id int primary key default 1 check (id = 1),
  tahun_kkn text not null default '2026',
  kelompok text not null default '26',
  desa text not null default 'Lengkongjaya',
  kecamatan text not null default 'Cigalontang',
  perguruan_tinggi text not null default 'Universitas Siliwangi',
  format_nomor_keluar text not null default '{NO}/KKN26-UNSIL/{BULAN_ROMAWI}/{TAHUN}',
  sekretaris_1_nama text not null default 'Sekretaris 1',
  sekretaris_2_nama text not null default 'Sekretaris 2',
  updated_at timestamptz not null default now()
);

insert into public.pengaturan_kkn (id)
values (1)
on conflict (id) do nothing;

-- 2. Tabel Buku Agenda Surat Masuk
create table if not exists public.surat_masuk (
  id uuid primary key default gen_random_uuid(),
  tanggal_diterima date not null,
  nomor_surat text not null,
  tanggal_surat date not null,
  asal_surat text not null,
  perihal text not null,
  keterangan text not null default '',
  status_tinjauan text not null default 'perlu_tinjauan'
    check (status_tinjauan in ('draft', 'perlu_tinjauan', 'revisi', 'selesai')),
  lampiran_path text,
  lampiran_nama text,
  lampiran_tipe text,
  dibuat_oleh text not null default '',
  ditinjau_oleh text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_surat_masuk_tanggal_diterima
  on public.surat_masuk (tanggal_diterima asc, created_at asc);

-- 3. Tabel Buku Agenda Surat Keluar
create table if not exists public.surat_keluar (
  id uuid primary key default gen_random_uuid(),
  nomor_urut int,
  tanggal_surat date not null,
  nomor_surat text not null,
  tujuan_surat text not null,
  perihal text not null,
  penanggung_jawab text not null default '',
  keterangan text not null default '',
  status_tinjauan text not null default 'perlu_tinjauan'
    check (status_tinjauan in ('draft', 'perlu_tinjauan', 'revisi', 'selesai')),
  lampiran_path text,
  lampiran_nama text,
  lampiran_tipe text,
  dibuat_oleh text not null default '',
  ditinjau_oleh text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_surat_keluar_tanggal_surat
  on public.surat_keluar (tanggal_surat asc, nomor_urut asc, created_at asc);

-- 4. Riwayat Catatan Tinjauan Antar Sekretaris
create table if not exists public.catatan_tinjauan (
  id uuid primary key default gen_random_uuid(),
  jenis_surat text not null check (jenis_surat in ('masuk', 'keluar')),
  surat_id uuid not null,
  penulis text not null,
  aksi text not null check (aksi in ('komentar', 'minta_revisi', 'setujui')),
  pesan text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_catatan_tinjauan_surat
  on public.catatan_tinjauan (jenis_surat, surat_id, created_at asc);

-- 5. Trigger otomatis perbarui kolom updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_pengaturan_kkn_updated_at on public.pengaturan_kkn;
create trigger trg_pengaturan_kkn_updated_at
  before update on public.pengaturan_kkn
  for each row execute function public.set_updated_at();

drop trigger if exists trg_surat_masuk_updated_at on public.surat_masuk;
create trigger trg_surat_masuk_updated_at
  before update on public.surat_masuk
  for each row execute function public.set_updated_at();

drop trigger if exists trg_surat_keluar_updated_at on public.surat_keluar;
create trigger trg_surat_keluar_updated_at
  before update on public.surat_keluar
  for each row execute function public.set_updated_at();

-- 6. Row Level Security (Hanya sekretaris yang login dapat membaca & mengubah data)
alter table public.pengaturan_kkn enable row level security;
alter table public.surat_masuk enable row level security;
alter table public.surat_keluar enable row level security;
alter table public.catatan_tinjauan enable row level security;

drop policy if exists "Sekretaris akses pengaturan_kkn" on public.pengaturan_kkn;
create policy "Sekretaris akses pengaturan_kkn"
  on public.pengaturan_kkn for all to authenticated
  using (true) with check (true);

drop policy if exists "Sekretaris akses surat_masuk" on public.surat_masuk;
create policy "Sekretaris akses surat_masuk"
  on public.surat_masuk for all to authenticated
  using (true) with check (true);

drop policy if exists "Sekretaris akses surat_keluar" on public.surat_keluar;
create policy "Sekretaris akses surat_keluar"
  on public.surat_keluar for all to authenticated
  using (true) with check (true);

drop policy if exists "Sekretaris akses catatan_tinjauan" on public.catatan_tinjauan;
create policy "Sekretaris akses catatan_tinjauan"
  on public.catatan_tinjauan for all to authenticated
  using (true) with check (true);

-- 7. Storage Bucket Privat untuk Lampiran File/Foto Surat
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'lampiran-surat',
  'lampiran-surat',
  false,
  10485760,
  array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do nothing;

drop policy if exists "Sekretaris baca lampiran" on storage.objects;
create policy "Sekretaris baca lampiran"
  on storage.objects for select to authenticated
  using (bucket_id = 'lampiran-surat');

drop policy if exists "Sekretaris unggah lampiran" on storage.objects;
create policy "Sekretaris unggah lampiran"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'lampiran-surat');

drop policy if exists "Sekretaris ubah lampiran" on storage.objects;
create policy "Sekretaris ubah lampiran"
  on storage.objects for update to authenticated
  using (bucket_id = 'lampiran-surat')
  with check (bucket_id = 'lampiran-surat');

drop policy if exists "Sekretaris hapus lampiran" on storage.objects;
create policy "Sekretaris hapus lampiran"
  on storage.objects for delete to authenticated
  using (bucket_id = 'lampiran-surat');

-- 8. Aktifkan Realtime Sync antar Sekretaris
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'surat_masuk'
  ) then
    alter publication supabase_realtime add table public.surat_masuk;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'surat_keluar'
  ) then
    alter publication supabase_realtime add table public.surat_keluar;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'catatan_tinjauan'
  ) then
    alter publication supabase_realtime add table public.catatan_tinjauan;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'pengaturan_kkn'
  ) then
    alter publication supabase_realtime add table public.pengaturan_kkn;
  end if;
end $$;
