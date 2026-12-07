import { CheckCircle2, Eye, Paperclip } from 'lucide-react'
import type { CatatanTinjauan, JenisSurat, SuratKeluar, SuratMasuk } from '../types/surat'
import { formatTanggalSingkat } from '../utils/dateFormat'
import { StatusBadge } from './StatusBadge'

interface ReviewQueueSectionProps {
  suratMasuk: SuratMasuk[]
  suratKeluar: SuratKeluar[]
  catatanList: CatatanTinjauan[]
  onOpenReview: (jenis: JenisSurat, item: SuratMasuk | SuratKeluar) => void
}

type QueueItem =
  | { jenis: 'masuk'; item: SuratMasuk; tanggal: string; pihak: string }
  | { jenis: 'keluar'; item: SuratKeluar; tanggal: string; pihak: string }

export function ReviewQueueSection({
  suratMasuk,
  suratKeluar,
  catatanList,
  onOpenReview,
}: ReviewQueueSectionProps) {
  const queueItems: QueueItem[] = [
    ...suratMasuk
      .filter((s) => s.status_tinjauan !== 'selesai')
      .map((item) => ({
        jenis: 'masuk' as const,
        item,
        tanggal: item.tanggal_diterima,
        pihak: item.asal_surat,
      })),
    ...suratKeluar
      .filter((s) => s.status_tinjauan !== 'selesai')
      .map((item) => ({
        jenis: 'keluar' as const,
        item,
        tanggal: item.tanggal_surat,
        pihak: item.tujuan_surat,
      })),
  ].sort((a, b) => {
    const priority = { revisi: 0, perlu_tinjauan: 1, draft: 2, selesai: 3 }
    const pDiff = priority[a.item.status_tinjauan] - priority[b.item.status_tinjauan]
    if (pDiff !== 0) return pDiff
    return b.item.updated_at.localeCompare(a.item.updated_at)
  })

  if (queueItems.length === 0) {
    return (
      <div className="rounded-xl border border-[#18181B]/10 bg-white px-6 py-14 text-center">
        <CheckCircle2 strokeWidth={1.5} className="mx-auto h-6 w-6 text-[#1B4332]" />
        <p className="mt-3 text-sm font-medium text-[#18181B]">
          Seluruh surat telah ditinjau dan selesai
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#18181B]/10 bg-white">
      <div className="divide-y divide-[#18181B]/10">
        {queueItems.map(({ jenis, item, tanggal, pihak }) => {
          const notes = catatanList.filter((c) => c.jenis_surat === jenis && c.surat_id === item.id)
          const latestNote = notes[notes.length - 1]
          return (
            <div
              key={`${jenis}-${item.id}`}
              className="flex flex-col gap-4 p-5 transition-colors duration-150 hover:bg-[#F8F7F4]/70 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[13px]">
                  <span className="font-medium text-[#18181B]">
                    {jenis === 'masuk' ? 'Surat masuk' : 'Surat keluar'}
                  </span>
                  <span className="font-mono text-[#1B4332]">{item.nomor_surat}</span>
                  <span className="font-mono text-[#4B4B50] tabular-nums">
                    {formatTanggalSingkat(tanggal)}
                  </span>
                  <StatusBadge status={item.status_tinjauan} compact />
                </div>

                <h3 className="mt-2 text-[15px] font-medium text-[#18181B]">{item.perihal}</h3>

                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#4B4B50]">
                  <span>{pihak}</span>
                  {item.dibuat_oleh && <span>Dicatat oleh {item.dibuat_oleh}</span>}
                  {item.lampiran_nama && (
                    <span className="inline-flex items-center gap-1">
                      <Paperclip strokeWidth={1.5} className="h-3.5 w-3.5" />
                      {item.lampiran_nama}
                    </span>
                  )}
                </div>

                {latestNote && (
                  <p className="mt-3 border-l-2 border-[#1B4332]/35 pl-3 text-[13px] text-[#18181B]">
                    <span className="font-medium">{latestNote.penulis}:</span> {latestNote.pesan}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end">
                <button
                  type="button"
                  onClick={() => onOpenReview(jenis, item)}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1B4332] px-4 text-[13px] font-medium text-white transition-colors duration-150 ease-quiet hover:bg-[#143326]"
                >
                  <Eye strokeWidth={1.5} className="h-4 w-4" />
                  Buka tinjauan
                </button>
                <span className="font-mono text-[12px] text-[#4B4B50] tabular-nums">
                  {notes.length} catatan
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
