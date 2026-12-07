import { useMemo, useRef, useState } from 'react'
import { FileText, Hash, Save, Trash2, Upload, X } from 'lucide-react'
import {
  STATUS_TINJAUAN_META,
  type LampiranTipe,
  type PengaturanKKN,
  type StatusTinjauan,
  type SuratKeluar,
  type SuratKeluarInput,
} from '../types/surat'
import { todayIsoDate } from '../utils/dateFormat'
import {
  buildMultiTujuanEntries,
  extractLeadingNumber,
  generateNomorSurat,
  getNextNomorUrut,
  isDuplicateNomorSurat,
  parseMultiTujuan,
} from '../utils/numbering'
import { uploadLampiran, type StorageMode } from '../services/dataService'

interface SuratKeluarFormModalProps {
  initialData?: SuratKeluar | null
  duplicateFrom?: SuratKeluar | null
  existingList: SuratKeluar[]
  pengaturan: PengaturanKKN
  activeSecretary: string
  storageMode: StorageMode
  onClose: () => void
  onSubmitSingle: (data: SuratKeluarInput, existingId?: string) => Promise<void>
  onSubmitBatch: (items: SuratKeluarInput[]) => Promise<void>
}

export function SuratKeluarFormModal({
  initialData,
  duplicateFrom,
  existingList,
  pengaturan,
  activeSecretary,
  storageMode,
  onClose,
  onSubmitSingle,
  onSubmitBatch,
}: SuratKeluarFormModalProps) {
  const isEdit = Boolean(initialData)
  const nextUrutDefault = useMemo(() => getNextNomorUrut(existingList), [existingList])
  const initialDate = initialData?.tanggal_surat ?? duplicateFrom?.tanggal_surat ?? todayIsoDate()

  const [multiMode, setMultiMode] = useState(false)
  const [modeNomorMulti, setModeNomorMulti] = useState<'berurutan' | 'sama'>('berurutan')
  const [tanggalSurat, setTanggalSurat] = useState(initialDate)
  const [kodeJenis, setKodeJenis] = useState('')
  const [nomorUrut, setNomorUrut] = useState<number>(initialData?.nomor_urut ?? nextUrutDefault)
  const [nomorSurat, setNomorSurat] = useState(
    initialData?.nomor_surat ??
      generateNomorSurat({
        nomorUrut: nextUrutDefault,
        tanggalSurat: initialDate,
        template: pengaturan.format_nomor_keluar,
      }),
  )
  const [tujuanSurat, setTujuanSurat] = useState(
    initialData?.tujuan_surat ?? duplicateFrom?.tujuan_surat ?? '',
  )
  const [multiTujuanRaw, setMultiTujuanRaw] = useState('')
  const [perihal, setPerihal] = useState(initialData?.perihal ?? duplicateFrom?.perihal ?? '')
  const [penanggungJawab, setPenanggungJawab] = useState(
    initialData?.penanggung_jawab ?? duplicateFrom?.penanggung_jawab ?? '',
  )
  const [keterangan, setKeterangan] = useState(
    initialData?.keterangan ?? duplicateFrom?.keterangan ?? '',
  )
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

  const templateUsesKode = pengaturan.format_nomor_keluar.includes('{KODE}')

  const duplicateWarning = useMemo(() => {
    if (multiMode && modeNomorMulti === 'berurutan') return false
    return isDuplicateNomorSurat(nomorSurat, existingList, initialData?.id)
  }, [multiMode, modeNomorMulti, nomorSurat, existingList, initialData?.id])

  const parsedMultiTujuan = useMemo(() => parseMultiTujuan(multiTujuanRaw), [multiTujuanRaw])

  const previewMultiEntries = useMemo(() => {
    if (!multiMode || parsedMultiTujuan.length === 0) return []
    return buildMultiTujuanEntries({
      tujuanList: parsedMultiTujuan,
      modeNomor: modeNomorMulti,
      startingNomorUrut: nomorUrut,
      nomorSuratJikaSama: nomorSurat,
      template: pengaturan.format_nomor_keluar,
      kode: kodeJenis,
      tanggal_surat: tanggalSurat,
      perihal,
      penanggung_jawab: penanggungJawab,
      keterangan,
      status_tinjauan: statusTinjauan,
      dibuat_oleh: activeSecretary,
      lampiran_path: lampiranPath,
      lampiran_nama: lampiranNama,
      lampiran_tipe: lampiranTipe,
    })
  }, [
    multiMode,
    parsedMultiTujuan,
    modeNomorMulti,
    nomorUrut,
    nomorSurat,
    pengaturan.format_nomor_keluar,
    kodeJenis,
    tanggalSurat,
    perihal,
    penanggungJawab,
    keterangan,
    statusTinjauan,
    activeSecretary,
    lampiranPath,
    lampiranNama,
    lampiranTipe,
  ])

  function handleAutoGenerateNomor(customDate = tanggalSurat, customKode = kodeJenis) {
    const freshNextUrut =
      isEdit && initialData?.nomor_urut ? initialData.nomor_urut : getNextNomorUrut(existingList)
    setNomorUrut(freshNextUrut)
    setNomorSurat(
      generateNomorSurat({
        nomorUrut: freshNextUrut,
        tanggalSurat: customDate,
        template: pengaturan.format_nomor_keluar,
        kode: customKode,
      }),
    )
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      const uploaded = await uploadLampiran(storageMode, 'keluar', file)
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
    setError(null)

    if (!perihal.trim()) {
      setError('Perihal surat wajib diisi')
      return
    }

    if (multiMode) {
      if (parsedMultiTujuan.length === 0) {
        setError('Masukkan minimal 1 tujuan surat (satu tujuan per baris)')
        return
      }
      setSaving(true)
      try {
        await onSubmitBatch(previewMultiEntries)
        onClose()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal menyimpan daftar surat keluar')
      } finally {
        setSaving(false)
      }
      return
    }

    if (!nomorSurat.trim() || !tujuanSurat.trim()) {
      setError('Nomor surat dan tujuan surat wajib diisi')
      return
    }

    setSaving(true)
    try {
      const derivedUrut = extractLeadingNumber(nomorSurat) ?? nomorUrut
      await onSubmitSingle(
        {
          nomor_urut: derivedUrut,
          tanggal_surat: tanggalSurat,
          nomor_surat: nomorSurat.trim(),
          tujuan_surat: tujuanSurat.trim(),
          perihal: perihal.trim(),
          penanggung_jawab: penanggungJawab.trim(),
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
      setError(err instanceof Error ? err.message : 'Gagal menyimpan surat keluar')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/45 p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#18181B]/12 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#18181B]/10 px-6 py-4">
          <h2 className="text-[18px] font-medium text-[#18181B]">
            {isEdit
              ? 'Ubah surat keluar'
              : duplicateFrom
                ? 'Duplikat surat keluar'
                : 'Buat surat keluar'}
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

          {/* Switch Mode Banyak Tujuan */}
          {!isEdit && (
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#18181B]/12 bg-[#F8F7F4] px-4 py-3">
              <span className="text-[13px] font-medium text-[#18181B]">
                Input banyak tujuan sekaligus (surat undangan)
              </span>
              <input
                type="checkbox"
                checked={multiMode}
                onChange={(e) => setMultiMode(e.target.checked)}
                className="h-4 w-4 accent-[#1B4332]"
              />
            </label>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[#18181B]">
                Tanggal surat
              </label>
              <input
                type="date"
                required
                value={tanggalSurat}
                onChange={(e) => {
                  const val = e.target.value
                  setTanggalSurat(val)
                  if (!isEdit) {
                    setNomorSurat(
                      generateNomorSurat({
                        nomorUrut,
                        tanggalSurat: val,
                        template: pengaturan.format_nomor_keluar,
                        kode: kodeJenis,
                      }),
                    )
                  }
                }}
                className="h-10 w-full rounded-lg border border-[#18181B]/15 bg-white px-3 font-mono text-sm text-[#18181B] focus:border-[#1B4332] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[#18181B]">
                Penanggung jawab
              </label>
              <input
                type="text"
                placeholder="Koordinator Desa atau Divisi Acara"
                value={penanggungJawab}
                onChange={(e) => setPenanggungJawab(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#18181B]/15 bg-white px-3 text-sm text-[#18181B] placeholder:text-[#4B4B50]/60 focus:border-[#1B4332] focus:outline-none"
              />
            </div>
          </div>

          {/* Nomor Surat */}
          <div className="space-y-2 rounded-xl border border-[#18181B]/12 bg-[#F8F7F4] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-[13px] font-medium text-[#18181B]">
                {multiMode && modeNomorMulti === 'berurutan'
                  ? 'Nomor surat awal'
                  : 'Nomor surat'}
              </label>
              <button
                type="button"
                onClick={() => handleAutoGenerateNomor()}
                className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#18181B]/15 bg-white px-2.5 text-[12px] font-medium text-[#1B4332] transition-colors duration-150 hover:bg-[#EDF3F0]"
              >
                <Hash strokeWidth={1.5} className="h-3.5 w-3.5" />
                Ambil nomor otomatis
              </button>
            </div>

            <div className={`grid gap-2 ${templateUsesKode ? 'sm:grid-cols-3' : 'grid-cols-1'}`}>
              {templateUsesKode && (
                <input
                  type="text"
                  placeholder="Kode (UND)"
                  value={kodeJenis}
                  onChange={(e) => {
                    const val = e.target.value
                    setKodeJenis(val)
                    setNomorSurat(
                      generateNomorSurat({
                        nomorUrut,
                        tanggalSurat,
                        template: pengaturan.format_nomor_keluar,
                        kode: val,
                      }),
                    )
                  }}
                  className="h-10 rounded-lg border border-[#18181B]/15 bg-white px-3 font-mono text-sm uppercase focus:border-[#1B4332] focus:outline-none"
                />
              )}
              <input
                type="text"
                required={!multiMode || modeNomorMulti === 'sama'}
                disabled={multiMode && modeNomorMulti === 'berurutan'}
                value={nomorSurat}
                onChange={(e) => setNomorSurat(e.target.value)}
                placeholder="001/KKN26-UNSIL/VII/2026"
                className={`${
                  templateUsesKode ? 'sm:col-span-2' : ''
                } h-10 w-full rounded-lg border border-[#18181B]/15 bg-white px-3 font-mono text-sm text-[#18181B] focus:border-[#1B4332] focus:outline-none disabled:bg-[#F1EFEA] disabled:text-[#4B4B50]`}
              />
            </div>

            {duplicateWarning && (
              <p className="border-l-2 border-[#18181B] pl-3 text-[13px] text-[#18181B]">
                Nomor <span className="font-mono font-medium">{nomorSurat}</span> sudah terdaftar.
                Gunakan tombol Ambil nomor otomatis bila tidak sengaja ganda.
              </p>
            )}
          </div>

          {/* Tujuan Surat */}
          {!multiMode ? (
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[#18181B]">
                Tujuan surat
              </label>
              <input
                type="text"
                required
                placeholder="Kepala Desa Lengkongjaya"
                value={tujuanSurat}
                onChange={(e) => setTujuanSurat(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#18181B]/15 bg-white px-3 text-sm text-[#18181B] placeholder:text-[#4B4B50]/60 focus:border-[#1B4332] focus:outline-none"
              />
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border border-[#18181B]/12 bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[13px] font-medium text-[#18181B]">
                  Daftar tujuan (satu penerima per baris)
                </label>
                <span className="font-mono text-[12px] text-[#1B4332] tabular-nums">
                  {parsedMultiTujuan.length} tujuan
                </span>
              </div>
              <textarea
                rows={4}
                required
                placeholder={`Kepala Desa Lengkongjaya\nKetua BPD Desa Lengkongjaya\nBabinsa Desa Lengkongjaya`}
                value={multiTujuanRaw}
                onChange={(e) => setMultiTujuanRaw(e.target.value)}
                className="w-full rounded-lg border border-[#18181B]/15 px-3 py-2 text-sm text-[#18181B] placeholder:text-[#4B4B50]/60 focus:border-[#1B4332] focus:outline-none"
              />
              <div className="flex flex-wrap gap-4 text-[13px] text-[#18181B]">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="modeNomorMulti"
                    checked={modeNomorMulti === 'berurutan'}
                    onChange={() => setModeNomorMulti('berurutan')}
                    className="accent-[#1B4332]"
                  />
                  Nomor berurutan ({String(nomorUrut).padStart(3, '0')},{' '}
                  {String(nomorUrut + 1).padStart(3, '0')})
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="modeNomorMulti"
                    checked={modeNomorMulti === 'sama'}
                    onChange={() => setModeNomorMulti('sama')}
                    className="accent-[#1B4332]"
                  />
                  Satu nomor sama
                </label>
              </div>

              {previewMultiEntries.length > 0 && (
                <div className="max-h-36 overflow-y-auto rounded-lg border border-[#18181B]/10 bg-[#F8F7F4] p-3">
                  <ul className="space-y-1.5 text-[13px]">
                    {previewMultiEntries.map((entry, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between gap-3 text-[#18181B]"
                      >
                        <span className="truncate">
                          {idx + 1}. {entry.tujuan_surat}
                        </span>
                        <span className="shrink-0 font-mono text-[12px] text-[#1B4332]">
                          {entry.nomor_surat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-[#18181B]">Perihal</label>
            <input
              type="text"
              required
              placeholder="Undangan Pembukaan KKN Kelompok 26"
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
              placeholder="Catatan pengiriman atau arsip"
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              className="w-full rounded-lg border border-[#18181B]/15 bg-white px-3 py-2 text-sm text-[#18181B] placeholder:text-[#4B4B50]/60 focus:border-[#1B4332] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-[#18181B]">Status</label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(['perlu_tinjauan', 'draft', 'selesai', 'revisi'] as StatusTinjauan[]).map((st) => {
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
                Lampiran draft atau scan (PDF, foto, atau Word)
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
                <Upload strokeWidth={1.5} className="h-4 w-4 text-[#4B4B50]" />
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
                {saving
                  ? 'Menyimpan'
                  : multiMode
                    ? `Simpan ${parsedMultiTujuan.length} surat keluar`
                    : isEdit
                      ? 'Simpan perubahan'
                      : 'Simpan surat keluar'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
