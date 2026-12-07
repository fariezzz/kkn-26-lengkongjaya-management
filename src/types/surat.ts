export type StatusTinjauan = 'draft' | 'perlu_tinjauan' | 'revisi' | 'selesai'

export type JenisSurat = 'masuk' | 'keluar'

export type AksiTinjauan = 'komentar' | 'minta_revisi' | 'setujui'

export type LampiranTipe = 'pdf' | 'image' | 'doc'

export interface PengaturanKKN {
  id: number
  tahun_kkn: string
  kelompok: string
  desa: string
  kecamatan: string
  perguruan_tinggi: string
  format_nomor_keluar: string
  sekretaris_1_nama: string
  sekretaris_2_nama: string
  updated_at?: string
}

export interface SuratMasuk {
  id: string
  tanggal_diterima: string // YYYY-MM-DD
  nomor_surat: string
  tanggal_surat: string // YYYY-MM-DD
  asal_surat: string
  perihal: string
  keterangan: string
  status_tinjauan: StatusTinjauan
  lampiran_path: string | null
  lampiran_nama: string | null
  lampiran_tipe: LampiranTipe | null
  dibuat_oleh: string
  ditinjau_oleh: string | null
  created_at: string
  updated_at: string
}

export interface SuratKeluar {
  id: string
  nomor_urut: number | null
  tanggal_surat: string // YYYY-MM-DD
  nomor_surat: string
  tujuan_surat: string
  perihal: string
  penanggung_jawab: string
  keterangan: string
  status_tinjauan: StatusTinjauan
  lampiran_path: string | null
  lampiran_nama: string | null
  lampiran_tipe: LampiranTipe | null
  dibuat_oleh: string
  ditinjau_oleh: string | null
  created_at: string
  updated_at: string
}

export interface CatatanTinjauan {
  id: string
  jenis_surat: JenisSurat
  surat_id: string
  penulis: string
  aksi: AksiTinjauan
  pesan: string
  created_at: string
}

export interface SuratMasukInput {
  tanggal_diterima: string
  nomor_surat: string
  tanggal_surat: string
  asal_surat: string
  perihal: string
  keterangan: string
  status_tinjauan: StatusTinjauan
  lampiran_path?: string | null
  lampiran_nama?: string | null
  lampiran_tipe?: LampiranTipe | null
  dibuat_oleh: string
}

export interface SuratKeluarInput {
  nomor_urut: number | null
  tanggal_surat: string
  nomor_surat: string
  tujuan_surat: string
  perihal: string
  penanggung_jawab: string
  keterangan: string
  status_tinjauan: StatusTinjauan
  lampiran_path?: string | null
  lampiran_nama?: string | null
  lampiran_tipe?: LampiranTipe | null
  dibuat_oleh: string
}

export type ModeTandaTangan = 'kosong' | 'sekretaris_1' | 'sekretaris_2' | 'custom'

export interface ExportOptions {
  cakupan: 'masuk' | 'keluar' | 'keduanya'
  tanggalMulai: string
  tanggalSelesai: string
  sertakanDraft: boolean
  modeTandaTangan: ModeTandaTangan
  namaTandaTanganCustom: string
  barisKosongTambahan: number
}

export interface BackupDataJSON {
  version: string
  exportedAt: string
  pengaturan: PengaturanKKN
  suratMasuk: SuratMasuk[]
  suratKeluar: SuratKeluar[]
  catatanTinjauan: CatatanTinjauan[]
}

export const DEFAULT_PENGATURAN_KKN: PengaturanKKN = {
  id: 1,
  tahun_kkn: '2026',
  kelompok: '26',
  desa: 'Lengkongjaya',
  kecamatan: 'Cigalontang',
  perguruan_tinggi: 'Universitas Siliwangi',
  format_nomor_keluar: '{NO}/KKN26-UNSIL/{BULAN_ROMAWI}/{TAHUN}',
  sekretaris_1_nama: 'Sekretaris 1',
  sekretaris_2_nama: 'Sekretaris 2',
}

export const STATUS_TINJAUAN_META: Record<
  StatusTinjauan,
  {
    label: string
    shortLabel: string
    textClass: string
  }
> = {
  draft: {
    label: 'Draft',
    shortLabel: 'Draft',
    textClass: 'text-[#4B4B50] font-normal',
  },
  perlu_tinjauan: {
    label: 'Perlu tinjauan',
    shortLabel: 'Perlu tinjauan',
    textClass: 'text-[#18181B] font-medium',
  },
  revisi: {
    label: 'Perlu revisi',
    shortLabel: 'Perlu revisi',
    textClass: 'text-[#18181B] font-medium underline decoration-[#18181B]/45 underline-offset-4',
  },
  selesai: {
    label: 'Selesai',
    shortLabel: 'Selesai',
    textClass: 'text-[#1B4332] font-medium',
  },
}
