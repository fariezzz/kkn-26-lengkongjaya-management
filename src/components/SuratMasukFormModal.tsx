import { useRef, useState } from 'react'
import { Camera, FileText, Save, Trash2, X } from 'lucide-react'
import {
  STATUS_TINJAUAN_META,
  type LampiranTipe,
  type StatusTinjauan,
  type SuratMasuk,
  type SuratMasukInput,
} from '../types/surat'
import { todayIsoDate } from '../utils/dateFormat'
import { uploadLampiran, type StorageMode } from '../services/dataService'

interface SuratMasukFormModalProps {
  initialData?: SuratMasuk | null
  activeSecretary: string
  storageMode: StorageMode
  onClose: () => void
  onSubmit: (data: SuratMasukInput, existingId?: string) => Promise<void>
}

export function SuratMasukFormModal({
  initialData,
  activeSecretary,
  storageMode,
  onClose,
  onSubmit,
}: SuratMasukFormModalProps) {
  const isEdit = Boolean(initialData)
  const [tanggalDiterima, setTanggalDiterima] = useState(
    initialData?.tanggal_diterima ?? todayIsoDate(),
  )
  const [tanggalSurat, setTanggalSurat] = useState(initialData?.tanggal_surat ?? todayIsoDate())
  const [nomorSurat, setNomorSurat] = useState(initialData?.nomor_surat ?? '')
  const [asalSurat, setAsalSurat] = useState(initialData?.asal_surat ?? '')
  const [perihal, setPerihal] = useState(initialData?.perihal ?? '')
  const [keterangan, setKeterangan] = useState(initialData?.keterangan ?? '')
  const [statusTinjauan, setStatusTinjauan] = useState<StatusTinjauan>(
    initialData?.status_tinjauan ?? 'perlu_tinjauan',
  )

  const [lampiranPath, setLampiranPath] = useState<string | null>(
    initialData?.lampiran_path ?? null,
  )
  const [lampiranNama, setLampiranNama] = useState<string | null>(
    initialData?.lampiran_nama ?? null,
  )
  const [lampiranTipe, setLampiranTipe] = useState<LampiranTipe | null>(
    initialData?.lampiran_tipe ?? null,
  )

  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      const uploaded = await uploadLampiran(storageMode, 'masuk', file)
      setLampiranPath(uploaded.lampiran_path)
      setLampiranNama(uploaded.lampiran_nama)
      setLampiranTipe(uploaded.lampiran_tipe)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah lampiran')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!nomorSurat.trim() || !asalSurat.trim() || !perihal.trim()) {
      setError('Nomor surat, asal surat, dan perihal wajib diisi')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onSubmit(
        {
          tanggal_diterima: tanggalDiterima,
          tanggal_surat: tanggalSurat,
          nomor_surat: nomorSurat.trim(),
          asal_surat: asalSurat.trim(),
          perihal: perihal.trim(),
          keterangan: keterangan.trim(),
          status_tinjauan: statusTinjauan,
          lampiran_path: lampiranPath,
          lampiran_nama: lampiranNama,
          lampiran_tipe: lampiranTipe,
          dibuat_oleh: initialData?.dibuat_oleh || activeSecretary,
        },
        initialData?.id,
      )
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan surat masuk')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/45 p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#18181B]/12 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#18181B]/10 px-6 py-4">
          <h2 className="text-[18px] font-medium text-[#18181B]">
            {isEdit ? 'Ubah surat masuk' : 'Catat surat masuk'}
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

        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto px-6 py-5">
          {error && (
            <div className="rounded-lg border border-[#18181B]/25 bg-[#F8F7F4] px-4 py-3 text-[13px] font-medium text-[#18181B]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[#18181B]">
                Tanggal diterima
              </label>
              <input
                type="date"
                required
                value={tanggalDiterima}
                onChange={(e) => setTanggalDiterima(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#18181B]/15 bg-white px-3 font-mono text-sm text-[#18181B] focus:border-[#1B4332] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[#18181B]">
                Tanggal surat
              </label>
              <input
                type="date"
                required
                value={tanggalSurat}
                onChange={(e) => setTanggalSurat(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#18181B]/15 bg-white px-3 font-mono text-sm text-[#18181B] focus:border-[#1B4332] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[#18181B]">
                Nomor surat
              </label>
              <input
                type="text"
                required
                placeholder="005/42/Ds-Lkj/VII/2026"
                value={nomorSurat}
                onChange={(e) => setNomorSurat(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#18181B]/15 bg-white px-3 font-mono text-sm text-[#18181B] placeholder:text-[#4B4B50]/60 focus:border-[#1B4332] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[#18181B]">
                Asal surat
              </label>
              <input
                type="text"
                required
                placeholder="Pemerintah Desa Lengkongjaya"
                value={asalSurat}
                onChange={(e) => setAsalSurat(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#18181B]/15 bg-white px-3 text-sm text-[#18181B] placeholder:text-[#4B4B50]/60 focus:border-[#1B4332] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-[#18181B]">Perihal</label>
            <input
              type="text"
              required
              placeholder="Undangan Rapat Koordinasi Desa"
              value={perihal}
              onChange={(e) => setPerihal(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#18181B]/15 bg-white px-3 text-sm text-[#18181B] placeholder:text-[#4B4B50]/60 focus:border-[#1B4332] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-[#18181B]">
              Keterangan
            </label>
            <textarea
              rows={2}
              placeholder="Catatan disposisi atau tindak lanjut"
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              className="w-full rounded-lg border border-[#18181B]/15 bg-white px-3 py-2 text-sm text-[#18181B] placeholder:text-[#4B4B50]/60 focus:border-[#1B4332] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-[#18181B]">Status</label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(['perlu_tinjauan', 'selesai', 'revisi', 'draft'] as StatusTinjauan[]).map((st) => {
                const meta = STATUS_TINJAUAN_META[st]
                const active = statusTinjauan === st
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusTinjauan(st)}
                    className={`h-9 rounded-lg border px-3 text-left text-[13px] font-medium transition-colors duration-150 ${
                      active
                        ? 'border-[#1B4332] bg-[#EDF3F0] text-[#1B4332]'
                        : 'border-[#18181B]/12 bg-white text-[#18181B] hover:bg-[#F8F7F4]'
                    }`}
                  >
                    {meta.shortLabel}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Lampiran */}
          <div className="rounded-xl border border-[#18181B]/12 bg-[#F8F7F4] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#18181B]">
                Lampiran surat (PDF, foto, atau Word)
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,application/pdf,.doc,.docx"
                onChange={handleFileSelect}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#18181B]/15 bg-white px-3 text-[13px] font-medium text-[#18181B] transition-colors duration-150 hover:bg-[#F1EFEA] disabled:opacity-60"
              >
                <Camera strokeWidth={1.5} className="h-4 w-4 text-[#4B4B50]" />
                {uploading ? 'Mengunggah' : lampiranNama ? 'Ganti file' : 'Pilih file'}
              </button>
            </div>

            {lampiranNama && (
              <div className="mt-3 flex items-center justify-between rounded-lg border border-[#18181B]/10 bg-white px-3 py-2 text-[13px]">
                <div className="flex min-w-0 items-center gap-2">
                  <FileText strokeWidth={1.5} className="h-4 w-4 shrink-0 text-[#4B4B50]" />
                  <span className="truncate font-medium text-[#18181B]">{lampiranNama}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLampiranPath(null)
                    setLampiranNama(null)
                    setLampiranTipe(null)
                  }}
                  className="ml-2 inline-flex h-7 w-7 items-center justify-center rounded-md text-[#4B4B50] hover:bg-[#F1EFEA] hover:text-[#18181B]"
                  aria-label="Hapus lampiran"
                >
                  <Trash2 strokeWidth={1.5} className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-[#18181B]/10 pt-4">
            <span className="text-[13px] text-[#4B4B50]">Petugas: {activeSecretary}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-lg border border-[#18181B]/15 bg-white px-4 text-[13px] font-medium text-[#18181B] transition-colors duration-150 hover:bg-[#F1EFEA]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1B4332] px-4 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#143326] disabled:opacity-60"
              >
                <Save strokeWidth={1.5} className="h-4 w-4" />
                {saving ? 'Menyimpan' : isEdit ? 'Simpan perubahan' : 'Simpan surat masuk'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
