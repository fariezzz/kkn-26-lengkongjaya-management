import { useEffect, useRef, useState } from 'react'
import {
  Check,
  Download,
  ExternalLink,
  FileText,
  RotateCcw,
  Send,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import type {
  AksiTinjauan,
  CatatanTinjauan,
  JenisSurat,
  StatusTinjauan,
  SuratKeluar,
  SuratMasuk,
} from '../types/surat'
import { formatDateTimeIndonesia, formatTanggalIndonesia } from '../utils/dateFormat'
import {
  resolveLampiranPreviewUrl,
  uploadLampiran,
  type StorageMode,
  type UploadedAttachment,
} from '../services/dataService'
import { StatusBadge } from './StatusBadge'

interface ReviewDrawerProps {
  jenis: JenisSurat
  surat: SuratMasuk | SuratKeluar
  catatanList: CatatanTinjauan[]
  activeSecretary: string
  storageMode: StorageMode
  onClose: () => void
  onSubmitReviewAction: (params: {
    jenis: JenisSurat
    suratId: string
    aksi: AksiTinjauan
    pesan: string
    nextStatus?: StatusTinjauan
  }) => Promise<void>
  onAttachFile: (jenis: JenisSurat, suratId: string, uploaded: UploadedAttachment) => Promise<void>
}

export function ReviewDrawer({
  jenis,
  surat,
  catatanList,
  activeSecretary,
  storageMode,
  onClose,
  onSubmitReviewAction,
  onAttachFile,
}: ReviewDrawerProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [pesan, setPesan] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const itemNotes = catatanList
    .filter((c) => c.jenis_surat === jenis && c.surat_id === surat.id)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))

  useEffect(() => {
    let active = true
    async function loadPreview() {
      if (!surat.lampiran_path) {
        setPreviewUrl(null)
        return
      }
      setLoadingPreview(true)
      setError(null)
      try {
        const url = await resolveLampiranPreviewUrl(storageMode, surat.lampiran_path)
        if (active) setPreviewUrl(url)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat lampiran')
        }
      } finally {
        if (active) setLoadingPreview(false)
      }
    }
    loadPreview()
    return () => {
      active = false
    }
  }, [storageMode, surat.lampiran_path])

  async function handleAction(aksi: AksiTinjauan, nextStatus?: StatusTinjauan) {
    const trimmed = pesan.trim()
    if (aksi === 'minta_revisi' && !trimmed) {
      setError('Tuliskan catatan singkat mengenai bagian yang perlu direvisi')
      return
    }
    if (aksi === 'komentar' && !trimmed) {
      return
    }

    const finalMessage =
      trimmed ||
      (aksi === 'setujui' ? 'Surat telah ditinjau dan disetujui' : 'Meminta revisi surat')

    setSubmitting(true)
    setError(null)
    try {
      await onSubmitReviewAction({
        jenis,
        suratId: surat.id,
        aksi,
        pesan: finalMessage,
        nextStatus,
      })
      setPesan('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan tinjauan')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleQuickUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      const uploaded = await uploadLampiran(storageMode, jenis, file)
      await onAttachFile(jenis, surat.id, uploaded)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah lampiran')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const isMasuk = jenis === 'masuk'
  const masuk = isMasuk ? (surat as SuratMasuk) : null
  const keluar = !isMasuk ? (surat as SuratKeluar) : null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/45 p-2 sm:p-4">
      <div className="flex h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#18181B]/12 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#18181B]/10 px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[13px]">
              <span className="font-medium text-[#4B4B50]">
                {isMasuk ? 'Surat masuk' : 'Surat keluar'}
              </span>
              <span className="font-mono font-medium text-[#1B4332]">{surat.nomor_surat}</span>
              <StatusBadge status={surat.status_tinjauan} />
            </div>
            <h2 className="mt-1 truncate text-[18px] font-medium text-[#18181B]">
              {surat.perihal}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#4B4B50] transition-colors duration-150 hover:bg-[#F1EFEA] hover:text-[#18181B]"
            aria-label="Tutup"
          >
            <X strokeWidth={1.5} className="h-4 w-4" />
          </button>
        </div>

        {/* Split Content */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12 lg:overflow-hidden">
          {/* Kiri: Detail & Pratinjau */}
          <div className="flex flex-col border-b border-[#18181B]/10 bg-[#F8F7F4] lg:col-span-7 lg:overflow-y-auto lg:border-r lg:border-b-0">
            <div className="grid grid-cols-2 gap-4 border-b border-[#18181B]/10 bg-white px-6 py-4 text-[13px] sm:grid-cols-3">
              {isMasuk && masuk ? (
                <>
                  <div>
                    <span className="text-[#4B4B50]">Tanggal diterima</span>
                    <p className="mt-1 font-mono text-[#18181B] tabular-nums">
                      {formatTanggalIndonesia(masuk.tanggal_diterima)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#4B4B50]">Tanggal surat</span>
                    <p className="mt-1 font-mono text-[#18181B] tabular-nums">
                      {formatTanggalIndonesia(masuk.tanggal_surat)}
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <span className="text-[#4B4B50]">Asal surat</span>
                    <p className="mt-1 font-medium text-[#18181B]">{masuk.asal_surat}</p>
                  </div>
                </>
              ) : (
                keluar && (
                  <>
                    <div>
                      <span className="text-[#4B4B50]">Tanggal surat</span>
                      <p className="mt-1 font-mono text-[#18181B] tabular-nums">
                        {formatTanggalIndonesia(keluar.tanggal_surat)}
                      </p>
                    </div>
                    <div>
                      <span className="text-[#4B4B50]">Tujuan surat</span>
                      <p className="mt-1 font-medium text-[#18181B]">{keluar.tujuan_surat}</p>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <span className="text-[#4B4B50]">Penanggung jawab</span>
                      <p className="mt-1 font-medium text-[#18181B]">
                        {keluar.penanggung_jawab || '-'}
                      </p>
                    </div>
                  </>
                )
              )}

              <div className="col-span-2 sm:col-span-3">
                <span className="text-[#4B4B50]">Keterangan</span>
                <p className="mt-1 text-[#18181B]">{surat.keterangan || '-'}</p>
              </div>
              <div className="col-span-2 flex flex-wrap gap-6 text-[13px] text-[#4B4B50] sm:col-span-3">
                <span>
                  Dicatat oleh <strong className="font-medium text-[#18181B]">{surat.dibuat_oleh || '-'}</strong>
                </span>
                {surat.ditinjau_oleh && (
                  <span>
                    Disetujui oleh <strong className="font-medium text-[#1B4332]">{surat.ditinjau_oleh}</strong>
                  </span>
                )}
              </div>
            </div>

            {/* Area Pratinjau File */}
            <div className="flex flex-1 flex-col p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="truncate text-[13px] font-medium text-[#18181B]">
                  {surat.lampiran_nama ? `Lampiran: ${surat.lampiran_nama}` : 'Lampiran surat'}
                </span>

                <div className="flex items-center gap-1.5">
                  {surat.lampiran_tipe === 'image' && previewUrl && (
                    <>
                      <button
                        type="button"
                        onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#18181B]/12 bg-white text-[#18181B] hover:bg-[#F1EFEA]"
                        aria-label="Perkecil"
                      >
                        <ZoomOut strokeWidth={1.5} className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#18181B]/12 bg-white text-[#18181B] hover:bg-[#F1EFEA]"
                        aria-label="Perbesar"
                      >
                        <ZoomIn strokeWidth={1.5} className="h-4 w-4" />
                      </button>
                    </>
                  )}

                  {previewUrl && (
                    <a
                      href={previewUrl}
                      download={surat.lampiran_nama || 'lampiran-surat'}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#18181B]/12 bg-white px-3 text-[13px] font-medium text-[#18181B] hover:bg-[#F1EFEA]"
                    >
                      <Download strokeWidth={1.5} className="h-3.5 w-3.5" />
                      Unduh
                    </a>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,application/pdf,.doc,.docx"
                    onChange={handleQuickUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#18181B] px-3 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#1B4332] disabled:opacity-60"
                  >
                    <Upload strokeWidth={1.5} className="h-3.5 w-3.5" />
                    {uploading ? 'Mengunggah' : surat.lampiran_nama ? 'Ganti file' : 'Unggah file'}
                  </button>
                </div>
              </div>

              <div className="flex min-h-[300px] flex-1 items-center justify-center overflow-auto rounded-xl border border-[#18181B]/10 bg-white p-4">
                {loadingPreview ? (
                  <p className="text-[13px] text-[#4B4B50]">Memuat pratinjau</p>
                ) : !surat.lampiran_path || !previewUrl ? (
                  <div className="text-center">
                    <FileText strokeWidth={1.5} className="mx-auto h-7 w-7 text-[#4B4B50]" />
                    <p className="mt-2 text-[13px] font-medium text-[#18181B]">
                      Belum ada lampiran file
                    </p>
                  </div>
                ) : surat.lampiran_tipe === 'pdf' ? (
                  <iframe
                    src={previewUrl}
                    title={surat.lampiran_nama || 'Pratinjau PDF'}
                    className="h-[460px] w-full rounded-lg border border-[#18181B]/10 lg:h-full"
                  />
                ) : surat.lampiran_tipe === 'image' ? (
                  <div className="flex h-full w-full items-center justify-center overflow-auto">
                    <img
                      src={previewUrl}
                      alt={surat.lampiran_nama || 'Lampiran surat'}
                      style={{ transform: `scale(${zoom})`, transformOrigin: 'center top' }}
                      className="max-h-[480px] rounded-lg object-contain transition-transform duration-150"
                    />
                  </div>
                ) : (
                  <div className="space-y-3 text-center">
                    <FileText strokeWidth={1.5} className="mx-auto h-8 w-8 text-[#18181B]" />
                    <p className="text-sm font-medium text-[#18181B]">{surat.lampiran_nama}</p>
                    <a
                      href={previewUrl}
                      download={surat.lampiran_nama || 'dokumen.docx'}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1B4332] px-4 text-[13px] font-medium text-white hover:bg-[#143326]"
                    >
                      <ExternalLink strokeWidth={1.5} className="h-4 w-4" />
                      Buka dokumen
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Kanan: Catatan Tinjauan */}
          <div className="flex flex-col bg-white lg:col-span-5 lg:overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#18181B]/10 px-6 py-4 text-[13px]">
              <span className="font-medium text-[#18181B]">
                Catatan tinjauan ({itemNotes.length})
              </span>
              <span className="text-[#4B4B50]">{activeSecretary}</span>
            </div>

            <div className="flex-1 divide-y divide-[#18181B]/8 overflow-y-auto px-6">
              {itemNotes.length === 0 ? (
                <div className="py-10 text-center text-[13px] text-[#4B4B50]">
                  Belum ada catatan tinjauan
                </div>
              ) : (
                itemNotes.map((note) => {
                  const aksiLabel =
                    note.aksi === 'setujui'
                      ? 'Disetujui'
                      : note.aksi === 'minta_revisi'
                        ? 'Minta revisi'
                        : 'Catatan'

                  return (
                    <div key={note.id} className="py-4 text-[13px]">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="flex items-baseline gap-3">
                          <span className="font-medium text-[#18181B]">{note.penulis}</span>
                          <span
                            className={
                              note.aksi === 'setujui'
                                ? 'font-medium text-[#1B4332]'
                                : 'text-[#4B4B50]'
                            }
                          >
                            {aksiLabel}
                          </span>
                        </div>
                        <span className="font-mono text-[12px] text-[#4B4B50] tabular-nums">
                          {formatDateTimeIndonesia(note.created_at)}
                        </span>
                      </div>
                      <p className="mt-1.5 leading-relaxed whitespace-pre-wrap text-[#18181B]">
                        {note.pesan}
                      </p>
                    </div>
                  )
                })
              )}
            </div>

            <div className="space-y-3 border-t border-[#18181B]/10 bg-[#F8F7F4] p-5">
              {error && (
                <div className="rounded-lg border border-[#18181B]/25 bg-white px-3 py-2 text-[13px] font-medium text-[#18181B]">
                  {error}
                </div>
              )}

              <textarea
                rows={2}
                value={pesan}
                onChange={(e) => setPesan(e.target.value)}
                placeholder="Tulis catatan pengecekan atau revisi"
                className="w-full rounded-lg border border-[#18181B]/15 bg-white px-3 py-2 text-[13px] text-[#18181B] placeholder:text-[#4B4B50]/65 focus:border-[#1B4332] focus:outline-none"
              />

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleAction('setujui', 'selesai')}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#1B4332] px-3 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#143326] disabled:opacity-60"
                >
                  <Check strokeWidth={1.5} className="h-4 w-4" />
                  Setujui dan selesai
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleAction('minta_revisi', 'revisi')}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#18181B]/20 bg-white px-3 text-[13px] font-medium text-[#18181B] transition-colors duration-150 hover:bg-[#F1EFEA] disabled:opacity-60"
                >
                  <RotateCcw strokeWidth={1.5} className="h-4 w-4" />
                  Minta revisi
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                {surat.status_tinjauan !== 'perlu_tinjauan' && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleAction('komentar', 'perlu_tinjauan')}
                    className="text-[13px] font-medium text-[#4B4B50] underline-offset-4 hover:text-[#18181B] hover:underline"
                  >
                    Tandai perlu tinjauan
                  </button>
                )}
                <button
                  type="button"
                  disabled={submitting || !pesan.trim()}
                  onClick={() => handleAction('komentar')}
                  className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#18181B]/15 bg-white px-3 text-[13px] font-medium text-[#18181B] hover:bg-[#F1EFEA] disabled:opacity-50"
                >
                  <Send strokeWidth={1.5} className="h-3.5 w-3.5" />
                  Kirim catatan
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
