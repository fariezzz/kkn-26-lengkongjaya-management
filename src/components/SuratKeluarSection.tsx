import { Copy, Eye, Paperclip, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import type { CatatanTinjauan, StatusTinjauan, SuratKeluar } from '../types/surat'
import { formatTanggalSingkat } from '../utils/dateFormat'
import { StatusBadge } from './StatusBadge'

interface SuratKeluarSectionProps {
  items: SuratKeluar[]
  catatanList: CatatanTinjauan[]
  searchQuery: string
  statusFilter: StatusTinjauan | 'semua' | 'butuh_aksi'
  onSearchChange: (q: string) => void
  onStatusFilterChange: (st: StatusTinjauan | 'semua' | 'butuh_aksi') => void
  onAdd: () => void
  onEdit: (item: SuratKeluar) => void
  onDuplicate: (item: SuratKeluar) => void
  onDelete: (item: SuratKeluar) => void
  onReview: (item: SuratKeluar) => void
}

export function SuratKeluarSection({
  items,
  catatanList,
  searchQuery,
  statusFilter,
  onSearchChange,
  onStatusFilterChange,
  onAdd,
  onEdit,
  onDuplicate,
  onDelete,
  onReview,
}: SuratKeluarSectionProps) {
  const filtered = items.filter((item) => {
    if (statusFilter === 'butuh_aksi') {
      if (item.status_tinjauan !== 'perlu_tinjauan' && item.status_tinjauan !== 'revisi') return false
    } else if (statusFilter !== 'semua' && item.status_tinjauan !== statusFilter) {
      return false
    }

    if (!searchQuery.trim()) return true
    const q = searchQuery.trim().toLowerCase()
    return (
      item.nomor_surat.toLowerCase().includes(q) ||
      item.tujuan_surat.toLowerCase().includes(q) ||
      item.perihal.toLowerCase().includes(q) ||
      item.penanggung_jawab.toLowerCase().includes(q) ||
      item.keterangan.toLowerCase().includes(q)
    )
  })

  function countNotes(id: string): number {
    return catatanList.filter((c) => c.jenis_surat === 'keluar' && c.surat_id === id).length
  }

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search
            strokeWidth={1.5}
            className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#4B4B50]"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari surat keluar"
            className="h-9 w-full rounded-lg border border-[#18181B]/12 bg-white pr-3 pl-9 text-sm text-[#18181B] placeholder:text-[#4B4B50]/70 transition-colors duration-150 focus:border-[#1B4332] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) =>
              onStatusFilterChange(e.target.value as StatusTinjauan | 'semua' | 'butuh_aksi')
            }
            aria-label="Filter status surat keluar"
            className="h-9 rounded-lg border border-[#18181B]/12 bg-white px-3 text-[13px] font-medium text-[#18181B] transition-colors duration-150 focus:border-[#1B4332] focus:outline-none"
          >
            <option value="semua">Semua status</option>
            <option value="butuh_aksi">Menunggu tinjauan</option>
            <option value="perlu_tinjauan">Perlu tinjauan</option>
            <option value="revisi">Perlu revisi</option>
            <option value="draft">Draft</option>
            <option value="selesai">Selesai</option>
          </select>

          <button
            type="button"
            onClick={onAdd}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1B4332] px-4 text-[13px] font-medium text-white transition-colors duration-150 ease-quiet hover:bg-[#143326] active:scale-[0.98]"
          >
            <Plus strokeWidth={1.5} className="h-4 w-4" />
            Buat surat keluar
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#18181B]/10 bg-white px-6 py-12 text-center">
          <p className="text-sm font-medium text-[#18181B]">Belum ada data surat keluar</p>
          <button
            type="button"
            onClick={onAdd}
            className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg border border-[#18181B]/15 bg-[#F8F7F4] px-4 text-[13px] font-medium text-[#18181B] transition-colors duration-150 hover:bg-[#F1EFEA]"
          >
            <Plus strokeWidth={1.5} className="h-4 w-4" />
            Buat surat pertama
          </button>
        </div>
      ) : (
        <>
          {/* Tabel desktop */}
          <div className="hidden overflow-hidden rounded-xl border border-[#18181B]/10 bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#18181B]/10 bg-[#F8F7F4] text-[13px] font-medium text-[#4B4B50]">
                    <th className="w-12 px-4 py-3 text-right font-mono font-normal">No</th>
                    <th className="px-4 py-3 font-medium">Nomor dan tanggal</th>
                    <th className="px-4 py-3 font-medium">Tujuan surat</th>
                    <th className="min-w-[260px] px-4 py-3 font-medium">Perihal</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#18181B]/8">
                  {filtered.map((item, idx) => {
                    const noteCount = countNotes(item.id)
                    return (
                      <tr
                        key={item.id}
                        className="transition-colors duration-150 hover:bg-[#F8F7F4]/80"
                      >
                        <td className="px-4 py-3 text-right align-top font-mono text-[13px] text-[#4B4B50] tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3 align-top whitespace-nowrap">
                          <div className="font-mono text-[13px] font-medium text-[#1B4332]">
                            {item.nomor_surat}
                          </div>
                          <div className="mt-0.5 font-mono text-[12px] text-[#4B4B50] tabular-nums">
                            {formatTanggalSingkat(item.tanggal_surat)}
                          </div>
                        </td>
                        <td className="px-4 py-3 align-top">
                          <div className="text-[14px] text-[#18181B]">{item.tujuan_surat}</div>
                          {item.penanggung_jawab && (
                            <div className="mt-0.5 text-[12px] text-[#4B4B50]">
                              PJ {item.penanggung_jawab}
                            </div>
                          )}
                        </td>
                        <td className="max-w-md px-4 py-3 align-top">
                          <div className="text-[14px] font-medium text-[#18181B]">
                            {item.perihal}
                          </div>
                          {item.keterangan && (
                            <div className="mt-0.5 line-clamp-1 text-[13px] text-[#4B4B50]">
                              {item.keterangan}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 align-top whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            <StatusBadge status={item.status_tinjauan} compact />
                            {(item.lampiran_nama || noteCount > 0) && (
                              <div className="flex items-center gap-3 text-[12px] text-[#4B4B50]">
                                {item.lampiran_nama && (
                                  <span
                                    className="inline-flex items-center gap-1"
                                    title={item.lampiran_nama}
                                  >
                                    <Paperclip strokeWidth={1.5} className="h-3.5 w-3.5" />
                                    Lampiran
                                  </span>
                                )}
                                {noteCount > 0 && (
                                  <span className="font-mono tabular-nums">
                                    {noteCount} catatan
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right align-top whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onReview(item)}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#18181B]/12 bg-white px-2.5 text-[13px] font-medium text-[#18181B] transition-colors duration-150 hover:border-[#1B4332] hover:text-[#1B4332]"
                            >
                              <Eye strokeWidth={1.5} className="h-4 w-4" />
                              Tinjau
                            </button>
                            <button
                              type="button"
                              onClick={() => onDuplicate(item)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#4B4B50] transition-colors duration-150 hover:bg-[#F1EFEA] hover:text-[#18181B]"
                              title="Duplikat surat"
                              aria-label="Duplikat surat keluar"
                            >
                              <Copy strokeWidth={1.5} className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEdit(item)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#4B4B50] transition-colors duration-150 hover:bg-[#F1EFEA] hover:text-[#18181B]"
                              title="Ubah"
                              aria-label="Ubah surat keluar"
                            >
                              <Pencil strokeWidth={1.5} className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(item)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#4B4B50] transition-colors duration-150 hover:bg-[#F1EFEA] hover:text-[#18181B]"
                              title="Hapus"
                              aria-label="Hapus surat keluar"
                            >
                              <Trash2 strokeWidth={1.5} className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Kartu mobile */}
          <div className="divide-y divide-[#18181B]/10 overflow-hidden rounded-xl border border-[#18181B]/10 bg-white md:hidden">
            {filtered.map((item, idx) => {
              const noteCount = countNotes(item.id)
              return (
                <div key={item.id} className="p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-mono text-[13px] font-medium text-[#1B4332]">
                      {idx + 1}. {item.nomor_surat}
                    </span>
                    <StatusBadge status={item.status_tinjauan} compact />
                  </div>
                  <h3 className="mt-1.5 text-[15px] font-medium text-[#18181B]">{item.perihal}</h3>
                  <p className="mt-1 text-[13px] text-[#4B4B50]">{item.tujuan_surat}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[12px] text-[#4B4B50] tabular-nums">
                    <span>{formatTanggalSingkat(item.tanggal_surat)}</span>
                    {item.penanggung_jawab && (
                      <span className="font-sans">PJ {item.penanggung_jawab}</span>
                    )}
                  </div>
                  {item.keterangan && (
                    <p className="mt-2 text-[13px] text-[#4B4B50]">{item.keterangan}</p>
                  )}
                  <div className="mt-3 flex items-center justify-between pt-2">
                    <div className="flex items-center gap-3 text-[12px] text-[#4B4B50]">
                      {item.lampiran_nama && (
                        <span className="inline-flex items-center gap-1">
                          <Paperclip strokeWidth={1.5} className="h-3.5 w-3.5" />
                          Lampiran
                        </span>
                      )}
                      {noteCount > 0 && (
                        <span className="font-mono tabular-nums">{noteCount} catatan</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onReview(item)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#18181B]/15 px-3 text-[13px] font-medium text-[#18181B]"
                      >
                        <Eye strokeWidth={1.5} className="h-4 w-4" />
                        Tinjau
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicate(item)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#4B4B50] hover:bg-[#F1EFEA]"
                        aria-label="Duplikat"
                      >
                        <Copy strokeWidth={1.5} className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#4B4B50] hover:bg-[#F1EFEA]"
                        aria-label="Ubah"
                      >
                        <Pencil strokeWidth={1.5} className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#4B4B50] hover:bg-[#F1EFEA]"
                        aria-label="Hapus"
                      >
                        <Trash2 strokeWidth={1.5} className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
