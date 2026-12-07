import { useMemo, useState } from 'react'
import { FileSpreadsheet, FileText, X } from 'lucide-react'
import type {
  ExportOptions,
  ModeTandaTangan,
  PengaturanKKN,
  SuratKeluar,
  SuratMasuk,
} from '../types/surat'
import { formatTanggalIndonesia } from '../utils/dateFormat'
import {
  filterSuratKeluarForExport,
  filterSuratMasukForExport,
  resolveNamaPetugasTandaTangan,
} from '../utils/exportFilter'

interface ExportAgendaModalProps {
  suratMasuk: SuratMasuk[]
  suratKeluar: SuratKeluar[]
  pengaturan: PengaturanKKN
  onClose: () => void
  onExportSuccess: (label: string) => void
}

export function ExportAgendaModal({
  suratMasuk,
  suratKeluar,
  pengaturan,
  onClose,
  onExportSuccess,
}: ExportAgendaModalProps) {
  const [options, setOptions] = useState<ExportOptions>({
    cakupan: 'keduanya',
    tanggalMulai: '',
    tanggalSelesai: '',
    sertakanDraft: false,
    modeTandaTangan: 'kosong',
    namaTandaTanganCustom: '',
    barisKosongTambahan: 0,
  })
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const filteredMasuk = useMemo(
    () => filterSuratMasukForExport(suratMasuk, options),
    [suratMasuk, options],
  )
  const filteredKeluar = useMemo(
    () => filterSuratKeluarForExport(suratKeluar, options),
    [suratKeluar, options],
  )
  const signatureLabel = useMemo(
    () => resolveNamaPetugasTandaTangan(options, pengaturan),
    [options, pengaturan],
  )

  async function handleExportPdf() {
    setExporting('pdf')
    setError(null)
    try {
      const { exportAgendaToPdf } = await import('../utils/exportPdf')
      exportAgendaToPdf(suratMasuk, suratKeluar, pengaturan, options)
      onExportSuccess('PDF Buku Agenda A4 Landscape berhasil diunduh')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat file PDF')
    } finally {
      setExporting(null)
    }
  }

  async function handleExportExcel() {
    setExporting('excel')
    setError(null)
    try {
      const { exportAgendaToExcel } = await import('../utils/exportExcel')
      await exportAgendaToExcel(suratMasuk, suratKeluar, pengaturan, options)
      onExportSuccess('Spreadsheet Excel (.xlsx) Buku Agenda berhasil diunduh')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat file Excel')
    } finally {
      setExporting(null)
    }
  }

  const extraMasukBlanks =
    filteredMasuk.length === 0
      ? Math.max(3, options.barisKosongTambahan)
      : options.barisKosongTambahan
  const extraKeluarBlanks =
    filteredKeluar.length === 0
      ? Math.max(4, options.barisKosongTambahan)
      : options.barisKosongTambahan

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/45 p-2 sm:p-4">
      <div className="flex h-[94vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl border border-[#18181B]/12 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#18181B]/10 px-6 py-4">
          <h2 className="text-[18px] font-medium text-[#18181B]">
            Export Buku Agenda Resmi (A4 Landscape)
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#4B4B50] transition-colors duration-150 hover:bg-[#F1EFEA] hover:text-[#18181B]"
            aria-label="Tutup"
          >
            <X strokeWidth={1.5} className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12 lg:overflow-hidden">
          {/* Panel Pengaturan */}
          <div className="space-y-5 border-b border-[#18181B]/10 bg-[#F8F7F4] p-6 lg:col-span-4 lg:overflow-y-auto lg:border-r lg:border-b-0">
            {error && (
              <div className="rounded-lg border border-[#18181B]/25 bg-white px-3.5 py-2.5 text-[13px] font-medium text-[#18181B]">
                {error}
              </div>
            )}

            <div>
              <label className="mb-2 block text-[13px] font-medium text-[#18181B]">
                Cakupan dokumen
              </label>
              <div className="grid grid-cols-3 gap-1.5 text-[13px]">
                {[
                  { id: 'keduanya', label: 'Keduanya' },
                  { id: 'masuk', label: 'Masuk' },
                  { id: 'keluar', label: 'Keluar' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setOptions((prev) => ({
                        ...prev,
                        cakupan: opt.id as ExportOptions['cakupan'],
                      }))
                    }
                    className={`h-9 rounded-lg border font-medium transition-colors duration-150 ${
                      options.cakupan === opt.id
                        ? 'border-[#1B4332] bg-[#1B4332] text-white'
                        : 'border-[#18181B]/15 bg-white text-[#18181B] hover:bg-[#F1EFEA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-[#18181B]/10 pt-4">
              <label className="block text-[13px] font-medium text-[#18181B]">
                Rentang tanggal
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  aria-label="Dari tanggal"
                  value={options.tanggalMulai}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, tanggalMulai: e.target.value }))
                  }
                  className="h-9 w-full rounded-lg border border-[#18181B]/15 bg-white px-2.5 font-mono text-[13px] focus:border-[#1B4332] focus:outline-none"
                />
                <input
                  type="date"
                  aria-label="Sampai tanggal"
                  value={options.tanggalSelesai}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, tanggalSelesai: e.target.value }))
                  }
                  className="h-9 w-full rounded-lg border border-[#18181B]/15 bg-white px-2.5 font-mono text-[13px] focus:border-[#1B4332] focus:outline-none"
                />
              </div>
              {(options.tanggalMulai || options.tanggalSelesai) && (
                <button
                  type="button"
                  onClick={() =>
                    setOptions((prev) => ({ ...prev, tanggalMulai: '', tanggalSelesai: '' }))
                  }
                  className="text-[13px] font-medium text-[#1B4332] hover:underline"
                >
                  Tampilkan semua tanggal
                </button>
              )}
            </div>

            <div className="space-y-2 border-t border-[#18181B]/10 pt-4">
              <label className="block text-[13px] font-medium text-[#18181B]">
                Petugas pencatat
              </label>
              <select
                value={options.modeTandaTangan}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    modeTandaTangan: e.target.value as ModeTandaTangan,
                  }))
                }
                className="h-9 w-full rounded-lg border border-[#18181B]/15 bg-white px-3 text-[13px] text-[#18181B] focus:border-[#1B4332] focus:outline-none"
              >
                <option value="kosong">Kosong: (................................)</option>
                <option value="sekretaris_1">Nama: ({pengaturan.sekretaris_1_nama})</option>
                <option value="sekretaris_2">Nama: ({pengaturan.sekretaris_2_nama})</option>
                <option value="custom">Tulis nama lain</option>
              </select>

              {options.modeTandaTangan === 'custom' && (
                <input
                  type="text"
                  placeholder="Nama lengkap petugas"
                  value={options.namaTandaTanganCustom}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, namaTandaTanganCustom: e.target.value }))
                  }
                  className="h-9 w-full rounded-lg border border-[#18181B]/15 bg-white px-3 text-[13px] focus:border-[#1B4332] focus:outline-none"
                />
              )}
            </div>

            <div className="space-y-3 border-t border-[#18181B]/10 pt-4">
              <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#18181B]">
                <input
                  type="checkbox"
                  checked={options.sertakanDraft}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, sertakanDraft: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#1B4332]"
                />
                Sertakan surat berstatus Draft
              </label>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-[13px] text-[#18181B]">
                  <span>Baris kosong tambahan</span>
                  <span className="font-mono font-medium text-[#1B4332] tabular-nums">
                    +{options.barisKosongTambahan}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  value={options.barisKosongTambahan}
                  onChange={(e) =>
                    setOptions((prev) => ({
                      ...prev,
                      barisKosongTambahan: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#1B4332]"
                />
              </div>
            </div>

            {/* Aksi Unduh */}
            <div className="space-y-2 border-t border-[#18181B]/10 pt-4">
              <button
                type="button"
                disabled={exporting !== null}
                onClick={handleExportPdf}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-4 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#143326] disabled:opacity-60"
              >
                <FileText strokeWidth={1.5} className="h-4 w-4" />
                {exporting === 'pdf' ? 'Menyiapkan PDF' : 'Unduh PDF (A4 Landscape)'}
              </button>
              <button
                type="button"
                disabled={exporting !== null}
                onClick={handleExportExcel}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#18181B]/20 bg-white px-4 text-[13px] font-medium text-[#18181B] transition-colors duration-150 hover:bg-[#F1EFEA] disabled:opacity-60"
              >
                <FileSpreadsheet strokeWidth={1.5} className="h-4 w-4" />
                {exporting === 'excel' ? 'Menyiapkan Excel' : 'Unduh Spreadsheet (.xlsx)'}
              </button>
            </div>
          </div>

          {/* Pratinjau Lembaran Kertas Resmi */}
          <div className="space-y-6 bg-[#ECEAE4] p-4 sm:p-6 lg:col-span-8 lg:overflow-y-auto">
            <div className="flex items-center justify-between text-[13px] text-[#4B4B50]">
              <span className="font-medium text-[#18181B]">Pratinjau dokumen cetak</span>
              <span className="font-mono text-[12px] tabular-nums">
                {options.cakupan !== 'keluar' && `Masuk ${filteredMasuk.length}`}
                {options.cakupan === 'keduanya' && ' / '}
                {options.cakupan !== 'masuk' && `Keluar ${filteredKeluar.length}`}
              </span>
            </div>

            {(options.cakupan === 'masuk' || options.cakupan === 'keduanya') && (
              <div className="font-serif-formal overflow-x-auto rounded-lg border border-[#18181B]/15 bg-white p-5 text-black shadow-sm">
                <div className="min-w-[560px]">
                  <div className="text-center leading-snug">
                    <h3 className="text-sm font-bold tracking-wide sm:text-base">
                      BUKU AGENDA SURAT MASUK
                    </h3>
                    <p className="text-xs font-bold sm:text-sm">
                      KULIAH KERJA NYATA (KKN) TAHUN {pengaturan.tahun_kkn}
                    </p>
                  </div>

                  <div className="mt-4 space-y-0.5 text-[11px] sm:text-xs">
                    <div className="flex">
                      <span className="w-32 shrink-0">Kelompok</span>
                      <span>: {pengaturan.kelompok}</span>
                    </div>
                    <div className="flex flex-wrap gap-y-0.5">
                      <span className="w-32 shrink-0">Desa</span>
                      <span className="w-44 shrink-0">: {pengaturan.desa}</span>
                      <span className="w-20 shrink-0">Kecamatan</span>
                      <span>: {pengaturan.kecamatan}</span>
                    </div>
                    <div className="flex">
                      <span className="w-32 shrink-0">Perguruan Tinggi</span>
                      <span>: {pengaturan.perguruan_tinggi}</span>
                    </div>
                  </div>

                  <table className="mt-3.5 w-full table-fixed border-collapse border border-black text-[11px]">
                    <thead>
                      <tr className="bg-[#F4F4F4] text-center font-bold">
                        <th className="w-[6%] border border-black px-1.5 py-1.5">No</th>
                        <th className="w-[13%] border border-black px-1.5 py-1.5">
                          Tanggal Diterima
                        </th>
                        <th className="w-[18%] border border-black px-1.5 py-1.5">Nomor Surat</th>
                        <th className="w-[13%] border border-black px-1.5 py-1.5">Tanggal Surat</th>
                        <th className="w-[16%] border border-black px-1.5 py-1.5">Asal Surat</th>
                        <th className="w-[21%] border border-black px-1.5 py-1.5">Perihal</th>
                        <th className="w-[13%] border border-black px-1.5 py-1.5">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMasuk.map((item, idx) => (
                        <tr key={item.id}>
                          <td className="border border-black px-1.5 py-1.5 text-center align-top">
                            {idx + 1}.
                          </td>
                          <td className="border border-black px-1.5 py-1.5 align-top break-words">
                            {formatTanggalIndonesia(item.tanggal_diterima)}
                          </td>
                          <td className="border border-black px-1.5 py-1.5 align-top break-words">
                            {item.nomor_surat}
                          </td>
                          <td className="border border-black px-1.5 py-1.5 align-top break-words">
                            {formatTanggalIndonesia(item.tanggal_surat)}
                          </td>
                          <td className="border border-black px-1.5 py-1.5 align-top break-words">
                            {item.asal_surat}
                          </td>
                          <td className="border border-black px-1.5 py-1.5 align-top break-words">
                            {item.perihal}
                          </td>
                          <td className="border border-black px-1.5 py-1.5 align-top break-words">
                            {item.keterangan}
                          </td>
                        </tr>
                      ))}
                      {Array.from({ length: extraMasukBlanks }).map((_, i) => (
                        <tr key={`blank-masuk-${i}`}>
                          <td className="h-7 border border-black px-1.5 py-1.5 text-center">
                            {filteredMasuk.length + i + 1}.
                          </td>
                          <td className="border border-black px-1.5 py-1.5" />
                          <td className="border border-black px-1.5 py-1.5" />
                          <td className="border border-black px-1.5 py-1.5" />
                          <td className="border border-black px-1.5 py-1.5" />
                          <td className="border border-black px-1.5 py-1.5" />
                          <td className="border border-black px-1.5 py-1.5" />
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="mt-5 flex justify-end pr-6 text-xs">
                    <div className="text-center">
                      <p>Petugas Pencatat,</p>
                      <div className="h-14" />
                      <p>{signatureLabel}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {(options.cakupan === 'keluar' || options.cakupan === 'keduanya') && (
              <div className="font-serif-formal overflow-x-auto rounded-lg border border-[#18181B]/15 bg-white p-5 text-black shadow-sm">
                <div className="min-w-[560px]">
                  <div className="text-center leading-snug">
                    <h3 className="text-sm font-bold tracking-wide sm:text-base">
                      BUKU AGENDA SURAT KELUAR
                    </h3>
                    <p className="text-xs font-bold sm:text-sm">
                      KULIAH KERJA NYATA (KKN) TAHUN {pengaturan.tahun_kkn}
                    </p>
                  </div>

                  <div className="mt-4 space-y-0.5 text-[11px] sm:text-xs">
                    <div className="flex">
                      <span className="w-32 shrink-0">Kelompok</span>
                      <span>: {pengaturan.kelompok}</span>
                    </div>
                    <div className="flex flex-wrap gap-y-0.5">
                      <span className="w-32 shrink-0">Desa</span>
                      <span className="w-44 shrink-0">: {pengaturan.desa}</span>
                      <span className="w-20 shrink-0">Kecamatan</span>
                      <span>: {pengaturan.kecamatan}</span>
                    </div>
                    <div className="flex">
                      <span className="w-32 shrink-0">Perguruan Tinggi</span>
                      <span>: {pengaturan.perguruan_tinggi}</span>
                    </div>
                  </div>

                  <table className="mt-3.5 w-full table-fixed border-collapse border border-black text-[11px]">
                    <thead>
                      <tr className="bg-[#F4F4F4] text-center font-bold">
                        <th className="w-[6%] border border-black px-1.5 py-1.5">No.</th>
                        <th className="w-[13%] border border-black px-1.5 py-1.5">Tanggal Surat</th>
                        <th className="w-[18%] border border-black px-1.5 py-1.5">Nomor Surat</th>
                        <th className="w-[16%] border border-black px-1.5 py-1.5">Tujuan Surat</th>
                        <th className="w-[21%] border border-black px-1.5 py-1.5">Perihal</th>
                        <th className="w-[13%] border border-black px-1.5 py-1.5">
                          Penanggung Jawab
                        </th>
                        <th className="w-[13%] border border-black px-1.5 py-1.5">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredKeluar.map((item, idx) => (
                        <tr key={item.id}>
                          <td className="border border-black px-1.5 py-1.5 text-center align-top">
                            {idx + 1}.
                          </td>
                          <td className="border border-black px-1.5 py-1.5 align-top break-words">
                            {formatTanggalIndonesia(item.tanggal_surat)}
                          </td>
                          <td className="border border-black px-1.5 py-1.5 align-top break-words">
                            {item.nomor_surat}
                          </td>
                          <td className="border border-black px-1.5 py-1.5 align-top break-words">
                            {item.tujuan_surat}
                          </td>
                          <td className="border border-black px-1.5 py-1.5 align-top break-words">
                            {item.perihal}
                          </td>
                          <td className="border border-black px-1.5 py-1.5 align-top break-words">
                            {item.penanggung_jawab}
                          </td>
                          <td className="border border-black px-1.5 py-1.5 align-top break-words">
                            {item.keterangan}
                          </td>
                        </tr>
                      ))}
                      {Array.from({ length: extraKeluarBlanks }).map((_, i) => (
                        <tr key={`blank-keluar-${i}`}>
                          <td className="h-7 border border-black px-1.5 py-1.5 text-center">
                            {filteredKeluar.length + i + 1}.
                          </td>
                          <td className="border border-black px-1.5 py-1.5" />
                          <td className="border border-black px-1.5 py-1.5" />
                          <td className="border border-black px-1.5 py-1.5" />
                          <td className="border border-black px-1.5 py-1.5" />
                          <td className="border border-black px-1.5 py-1.5" />
                          <td className="border border-black px-1.5 py-1.5" />
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="mt-5 flex justify-end pr-6 text-xs">
                    <div className="text-center">
                      <p>Petugas Pencatat,</p>
                      <div className="h-14" />
                      <p>{signatureLabel}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
