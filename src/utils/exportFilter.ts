import type { ExportOptions, PengaturanKKN, SuratKeluar, SuratMasuk } from '../types/surat'

export function filterSuratMasukForExport(
  list: SuratMasuk[],
  options: ExportOptions,
): SuratMasuk[] {
  return [...list]
    .filter((item) => {
      if (!options.sertakanDraft && item.status_tinjauan === 'draft') {
        return false
      }
      if (options.tanggalMulai && item.tanggal_diterima < options.tanggalMulai) {
        return false
      }
      if (options.tanggalSelesai && item.tanggal_diterima > options.tanggalSelesai) {
        return false
      }
      return true
    })
    .sort((a, b) => {
      const dateCmp = a.tanggal_diterima.localeCompare(b.tanggal_diterima)
      if (dateCmp !== 0) return dateCmp
      return a.created_at.localeCompare(b.created_at)
    })
}

export function filterSuratKeluarForExport(
  list: SuratKeluar[],
  options: ExportOptions,
): SuratKeluar[] {
  return [...list]
    .filter((item) => {
      if (!options.sertakanDraft && item.status_tinjauan === 'draft') {
        return false
      }
      if (options.tanggalMulai && item.tanggal_surat < options.tanggalMulai) {
        return false
      }
      if (options.tanggalSelesai && item.tanggal_surat > options.tanggalSelesai) {
        return false
      }
      return true
    })
    .sort((a, b) => {
      const dateCmp = a.tanggal_surat.localeCompare(b.tanggal_surat)
      if (dateCmp !== 0) return dateCmp
      const urutA = a.nomor_urut ?? Number.MAX_SAFE_INTEGER
      const urutB = b.nomor_urut ?? Number.MAX_SAFE_INTEGER
      if (urutA !== urutB) return urutA - urutB
      return a.created_at.localeCompare(b.created_at)
    })
}

export function resolveNamaPetugasTandaTangan(
  options: ExportOptions,
  pengaturan: PengaturanKKN,
): string {
  if (options.modeTandaTangan === 'sekretaris_1') {
    const nama = pengaturan.sekretaris_1_nama.trim()
    return nama ? `(${nama})` : '(................................)'
  }
  if (options.modeTandaTangan === 'sekretaris_2') {
    const nama = pengaturan.sekretaris_2_nama.trim()
    return nama ? `(${nama})` : '(................................)'
  }
  if (options.modeTandaTangan === 'custom') {
    const nama = options.namaTandaTanganCustom.trim()
    return nama ? `(${nama})` : '(................................)'
  }
  return '(................................)'
}
