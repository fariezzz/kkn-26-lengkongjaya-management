import type { PengaturanKKN, SuratKeluar, SuratMasuk } from '../types/surat'
import { todayIsoDate } from '../utils/dateFormat'
import { generateNomorSurat, getNextNomorUrut } from '../utils/numbering'

interface DashboardSummaryProps {
  suratMasuk: SuratMasuk[]
  suratKeluar: SuratKeluar[]
  pengaturan: PengaturanKKN
  onSelectReviewQueue: () => void
  onQuickCreateKeluar: () => void
  onGoMasuk: () => void
  onGoKeluar: () => void
}

export function DashboardSummary({
  suratMasuk,
  suratKeluar,
  pengaturan,
  onSelectReviewQueue,
  onQuickCreateKeluar,
  onGoMasuk,
  onGoKeluar,
}: DashboardSummaryProps) {
  const perluTinjauanMasuk = suratMasuk.filter(
    (s) => s.status_tinjauan === 'perlu_tinjauan' || s.status_tinjauan === 'revisi',
  ).length
  const perluTinjauanKeluar = suratKeluar.filter(
    (s) => s.status_tinjauan === 'perlu_tinjauan' || s.status_tinjauan === 'revisi',
  ).length
  const totalPerluTinjauan = perluTinjauanMasuk + perluTinjauanKeluar

  const nextUrut = getNextNomorUrut(suratKeluar)
  const nextNomorPreview = generateNomorSurat({
    nomorUrut: nextUrut,
    tanggalSurat: todayIsoDate(),
    template: pengaturan.format_nomor_keluar,
  })

  return (
    <section
      aria-label="Ringkasan buku agenda"
      className="grid grid-cols-2 divide-y divide-[#18181B]/10 rounded-xl border border-[#18181B]/10 bg-white lg:grid-cols-12 lg:divide-x lg:divide-y-0"
    >
      <button
        type="button"
        onClick={onGoMasuk}
        className="flex flex-col justify-between p-5 text-left transition-colors duration-150 ease-quiet hover:bg-[#F8F7F4] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#1B4332] lg:col-span-2 lg:rounded-l-xl"
      >
        <span className="text-[13px] text-[#4B4B50]">Surat masuk</span>
        <span className="mt-3 font-mono text-[28px] leading-none font-medium text-[#18181B] tabular-nums">
          {suratMasuk.length}
        </span>
      </button>

      <button
        type="button"
        onClick={onGoKeluar}
        className="flex flex-col justify-between border-l border-[#18181B]/10 p-5 text-left transition-colors duration-150 ease-quiet hover:bg-[#F8F7F4] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#1B4332] lg:col-span-2 lg:border-l-0"
      >
        <span className="text-[13px] text-[#4B4B50]">Surat keluar</span>
        <span className="mt-3 font-mono text-[28px] leading-none font-medium text-[#18181B] tabular-nums">
          {suratKeluar.length}
        </span>
      </button>

      <button
        type="button"
        onClick={onSelectReviewQueue}
        className="flex flex-col justify-between p-5 text-left transition-colors duration-150 ease-quiet hover:bg-[#F8F7F4] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#1B4332] lg:col-span-3"
      >
        <span className="text-[13px] text-[#4B4B50]">Menunggu tinjauan</span>
        <div className="mt-3 flex items-baseline gap-3">
          <span
            className={`font-mono text-[28px] leading-none font-medium tabular-nums ${
              totalPerluTinjauan > 0 ? 'text-[#1B4332]' : 'text-[#18181B]'
            }`}
          >
            {totalPerluTinjauan}
          </span>
          <span className="text-[13px] text-[#4B4B50]">
            {perluTinjauanMasuk} masuk, {perluTinjauanKeluar} keluar
          </span>
        </div>
      </button>

      <button
        type="button"
        onClick={onQuickCreateKeluar}
        className="flex flex-col justify-between border-l border-[#18181B]/10 p-5 text-left transition-colors duration-150 ease-quiet hover:bg-[#F8F7F4] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#1B4332] lg:col-span-5 lg:rounded-r-xl lg:border-l-0"
      >
        <span className="text-[13px] text-[#4B4B50]">Nomor keluar berikutnya</span>
        <div className="mt-3 flex items-baseline justify-between gap-4">
          <span
            className="truncate font-mono text-[15px] leading-none font-medium text-[#1B4332]"
            title={nextNomorPreview}
          >
            {nextNomorPreview}
          </span>
          <span className="shrink-0 text-[13px] font-medium text-[#18181B]">Catat baru</span>
        </div>
      </button>
    </section>
  )
}
