import { useRef, useState } from 'react'
import { Download, RotateCcw, Save, Trash2, Upload, X } from 'lucide-react'
import { DEFAULT_PENGATURAN_KKN, type BackupDataJSON, type PengaturanKKN } from '../types/surat'
import { todayIsoDate } from '../utils/dateFormat'
import { generateNomorSurat } from '../utils/numbering'
import type { StorageMode } from '../services/dataService'

interface SettingsModalProps {
  pengaturan: PengaturanKKN
  storageMode: StorageMode
  onClose: () => void
  onSave: (next: PengaturanKKN) => Promise<void>
  onDownloadBackup: () => void
  onImportBackup: (data: BackupDataJSON) => Promise<void>
  onClearLocalData: () => Promise<void>
}

export function SettingsModal({
  pengaturan,
  storageMode,
  onClose,
  onSave,
  onDownloadBackup,
  onImportBackup,
  onClearLocalData,
}: SettingsModalProps) {
  const [form, setForm] = useState<PengaturanKKN>({ ...pengaturan })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [importSuccess, setImportSuccess] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const previewNomor = generateNomorSurat({
    nomorUrut: 1,
    tanggalSurat: todayIsoDate(),
    template: form.format_nomor_keluar,
    kode: 'UND',
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await onSave(form)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan')
    } finally {
      setSaving(false)
    }
  }

  async function handleFileImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null)
    setImportSuccess(null)
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as BackupDataJSON
      await onImportBackup(parsed)
      setImportSuccess('Data backup JSON berhasil dipulihkan')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membaca file JSON backup')
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/45 p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#18181B]/12 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#18181B]/10 px-6 py-4">
          <h2 className="text-[18px] font-medium text-[#18181B]">Pengaturan buku agenda</h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#4B4B50] transition-colors duration-150 hover:bg-[#F1EFEA] hover:text-[#18181B]"
            aria-label="Tutup"
          >
            <X strokeWidth={1.5} className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 overflow-y-auto px-6 py-5">
          {error && (
            <div className="rounded-lg border border-[#18181B]/25 bg-[#F8F7F4] px-4 py-3 text-[13px] font-medium text-[#18181B]">
              {error}
            </div>
          )}
          {importSuccess && (
            <div className="rounded-lg border border-[#1B4332]/25 bg-[#EDF3F0] px-4 py-3 text-[13px] font-medium text-[#1B4332]">
              {importSuccess}
            </div>
          )}

          {/* Identitas KKN */}
          <div className="space-y-3">
            <h3 className="text-[14px] font-medium text-[#18181B]">Identitas kop buku agenda</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[13px] text-[#4B4B50]">Kelompok</label>
                <input
                  type="text"
                  required
                  value={form.kelompok}
                  onChange={(e) => setForm((f) => ({ ...f, kelompok: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[#18181B]/15 px-3 text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] text-[#4B4B50]">Tahun KKN</label>
                <input
                  type="text"
                  required
                  value={form.tahun_kkn}
                  onChange={(e) => setForm((f) => ({ ...f, tahun_kkn: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[#18181B]/15 px-3 font-mono text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] text-[#4B4B50]">Desa</label>
                <input
                  type="text"
                  required
                  value={form.desa}
                  onChange={(e) => setForm((f) => ({ ...f, desa: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[#18181B]/15 px-3 text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] text-[#4B4B50]">Kecamatan</label>
                <input
                  type="text"
                  required
                  value={form.kecamatan}
                  onChange={(e) => setForm((f) => ({ ...f, kecamatan: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[#18181B]/15 px-3 text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-[13px] text-[#4B4B50]">Perguruan tinggi</label>
                <input
                  type="text"
                  required
                  value={form.perguruan_tinggi}
                  onChange={(e) => setForm((f) => ({ ...f, perguruan_tinggi: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[#18181B]/15 px-3 text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Format Nomor */}
          <div className="space-y-2.5 border-t border-[#18181B]/10 pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-medium text-[#18181B]">
                Format penomoran surat keluar
              </h3>
              <button
                type="button"
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    format_nomor_keluar: DEFAULT_PENGATURAN_KKN.format_nomor_keluar,
                  }))
                }
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1B4332] hover:underline"
              >
                <RotateCcw strokeWidth={1.5} className="h-3.5 w-3.5" />
                Reset bawaan
              </button>
            </div>
            <input
              type="text"
              required
              value={form.format_nomor_keluar}
              onChange={(e) => setForm((f) => ({ ...f, format_nomor_keluar: e.target.value }))}
              className="h-10 w-full rounded-lg border border-[#18181B]/15 px-3 font-mono text-sm focus:border-[#1B4332] focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F8F7F4] px-3.5 py-2 text-[13px]">
              <span className="text-[#4B4B50]">
                Token: {'{NO}'}, {'{KODE}'}, {'{BULAN_ROMAWI}'}, {'{TAHUN}'}
              </span>
              <span className="font-mono font-medium text-[#1B4332]">{previewNomor}</span>
            </div>
          </div>

          {/* 2 Sekretaris */}
          <div className="space-y-3 border-t border-[#18181B]/10 pt-5">
            <h3 className="text-[14px] font-medium text-[#18181B]">Nama petugas sekretaris</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[13px] text-[#4B4B50]">Sekretaris 1</label>
                <input
                  type="text"
                  required
                  value={form.sekretaris_1_nama}
                  onChange={(e) => setForm((f) => ({ ...f, sekretaris_1_nama: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[#18181B]/15 px-3 text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] text-[#4B4B50]">Sekretaris 2</label>
                <input
                  type="text"
                  required
                  value={form.sekretaris_2_nama}
                  onChange={(e) => setForm((f) => ({ ...f, sekretaris_2_nama: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[#18181B]/15 px-3 text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Backup */}
          <div className="space-y-3 border-t border-[#18181B]/10 pt-5">
            <h3 className="text-[14px] font-medium text-[#18181B]">Cadangan data</h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onDownloadBackup}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#18181B]/15 bg-white px-3.5 text-[13px] font-medium text-[#18181B] hover:bg-[#F1EFEA]"
              >
                <Download strokeWidth={1.5} className="h-4 w-4 text-[#4B4B50]" />
                Unduh backup JSON
              </button>

              {storageMode === 'local' && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleFileImport}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#18181B]/15 bg-white px-3.5 text-[13px] font-medium text-[#18181B] hover:bg-[#F1EFEA]"
                  >
                    <Upload strokeWidth={1.5} className="h-4 w-4 text-[#4B4B50]" />
                    Pulihkan JSON
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      if (
                        window.confirm(
                          'Kosongkan semua data surat di penyimpanan lokal browser ini?',
                        )
                      ) {
                        await onClearLocalData()
                        onClose()
                      }
                    }}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#18181B]/15 bg-[#F8F7F4] px-3.5 text-[13px] font-medium text-[#18181B] hover:bg-[#F1EFEA]"
                  >
                    <Trash2 strokeWidth={1.5} className="h-4 w-4 text-[#4B4B50]" />
                    Kosongkan data lokal
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#18181B]/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-[#18181B]/15 bg-white px-4 text-[13px] font-medium text-[#18181B] hover:bg-[#F1EFEA]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1B4332] px-4 text-[13px] font-medium text-white hover:bg-[#143326] disabled:opacity-60"
            >
              <Save strokeWidth={1.5} className="h-4 w-4" />
              {saving ? 'Menyimpan' : 'Simpan pengaturan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
