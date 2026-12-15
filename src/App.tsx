import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  Check,
  ClipboardCheck,
  Cloud,
  CloudOff,
  FileDown,
  Inbox,
  LogOut,
  Menu,
  RefreshCw,
  Send,
  Settings,
  X,
} from 'lucide-react'
import { saveAs } from 'file-saver'
import { clearStoredSupabaseSession, isSupabaseConfigured, supabase } from './lib/supabase'
import {
  DEFAULT_PENGATURAN_KKN,
  type AksiTinjauan,
  type BackupDataJSON,
  type CatatanTinjauan,
  type JenisSurat,
  type PengaturanKKN,
  type StatusTinjauan,
  type SuratKeluar,
  type SuratKeluarInput,
  type SuratMasuk,
  type SuratMasukInput,
} from './types/surat'
import {
  addCatatanTinjauan,
  clearAllLocalData,
  createLocalBackup,
  createSuratKeluarBatch,
  createSuratMasuk,
  deleteSuratKeluar,
  deleteSuratMasuk,
  fetchAllData,
  getSavedActiveSecretary,
  restoreLocalBackup,
  saveActiveSecretary,
  savePengaturan,
  updateSuratKeluar,
  updateSuratMasuk,
  type StorageMode,
  type UploadedAttachment,
} from './services/dataService'
import { DashboardSummary } from './components/DashboardSummary'
import { SuratMasukSection } from './components/SuratMasukSection'
import { SuratKeluarSection } from './components/SuratKeluarSection'
import { ReviewQueueSection } from './components/ReviewQueueSection'
import { SuratMasukFormModal } from './components/SuratMasukFormModal'
import { SuratKeluarFormModal } from './components/SuratKeluarFormModal'
import { ReviewDrawer } from './components/ReviewDrawer'
import { ExportAgendaModal } from './components/ExportAgendaModal'
import { SettingsModal } from './components/SettingsModal'
import { AuthGateModal } from './components/AuthGateModal'

type ActiveTab = 'masuk' | 'keluar' | 'tinjauan'

export function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authChecked, setAuthChecked] = useState(!isSupabaseConfigured)
  const [authNotice, setAuthNotice] = useState<string | null>(null)
  const [forceLocalMode, setForceLocalMode] = useState(!isSupabaseConfigured)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const storageMode: StorageMode =
    isSupabaseConfigured && session && !forceLocalMode ? 'supabase' : 'local'

  const [pengaturan, setPengaturan] = useState<PengaturanKKN>(DEFAULT_PENGATURAN_KKN)
  const [suratMasuk, setSuratMasuk] = useState<SuratMasuk[]>([])
  const [suratKeluar, setSuratKeluar] = useState<SuratKeluar[]>([])
  const [catatanTinjauan, setCatatanTinjauan] = useState<CatatanTinjauan[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)

  const [activeSecretary, setActiveSecretary] = useState<string>(() =>
    getSavedActiveSecretary(DEFAULT_PENGATURAN_KKN.sekretaris_1_nama),
  )

  const [activeTab, setActiveTab] = useState<ActiveTab>('masuk')
  const [searchMasuk, setSearchMasuk] = useState('')
  const [statusFilterMasuk, setStatusFilterMasuk] = useState<
    StatusTinjauan | 'semua' | 'butuh_aksi'
  >('semua')
  const [searchKeluar, setSearchKeluar] = useState('')
  const [statusFilterKeluar, setStatusFilterKeluar] = useState<
    StatusTinjauan | 'semua' | 'butuh_aksi'
  >('semua')

  const [masukFormState, setMasukFormState] = useState<{
    open: boolean
    editing: SuratMasuk | null
  }>({ open: false, editing: null })

  const [keluarFormState, setKeluarFormState] = useState<{
    open: boolean
    editing: SuratKeluar | null
    duplicateFrom: SuratKeluar | null
  }>({ open: false, editing: null, duplicateFrom: null })

  const [reviewTarget, setReviewTarget] = useState<{
    jenis: JenisSurat
    id: string
  } | null>(null)

  const [showExportModal, setShowExportModal] = useState(false)
  const [showSettingsModal, setShowSettingsModal] = useState(false)
  const [showCloudGuideModal, setShowCloudGuideModal] = useState(false)

  const [toast, setToast] = useState<string | null>(null)

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr))
    }, 3500)
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthChecked(true)
      return
    }
    const client = supabase
    let active = true

    async function initAuth() {
      try {
        const { data, error } = await client.auth.getSession()
        if (!active) return
        if (error) {
          await client.auth.stopAutoRefresh()
          clearStoredSupabaseSession()
          await client.auth.signOut({ scope: 'local' }).catch(() => {})
          setSession(null)
          setAuthNotice('Sesi login sebelumnya sudah berakhir. Silakan masuk kembali.')
        } else {
          setSession(data.session)
        }
      } catch {
        if (!active) return
        await client.auth.stopAutoRefresh()
        clearStoredSupabaseSession()
        await client.auth.signOut({ scope: 'local' }).catch(() => {})
        setSession(null)
        setAuthNotice('Koneksi ke sesi login sebelumnya terputus. Silakan masuk kembali.')
      } finally {
        if (active) setAuthChecked(true)
      }
    }

    initAuth()

    const { data: listener } = client.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return
      if (event === 'SIGNED_OUT' || (event === 'TOKEN_REFRESHED' && !nextSession)) {
        client.auth.stopAutoRefresh()
        clearStoredSupabaseSession()
        setSession(null)
        return
      }
      setSession(nextSession)
      if (nextSession) {
        client.auth.startAutoRefresh()
        setAuthNotice(null)
        setForceLocalMode(false)
      }
    })
    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const loadData = useCallback(async (): Promise<boolean> => {
    setLoading(true)
    setSyncError(null)
    try {
      const data = await fetchAllData(storageMode)
      setPengaturan(data.pengaturan)
      setSuratMasuk(data.suratMasuk)
      setSuratKeluar(data.suratKeluar)
      setCatatanTinjauan(data.catatanTinjauan)
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat data buku agenda'
      if (storageMode === 'supabase' && /jwt|refresh token|unauthorized|401/i.test(msg)) {
        await supabase?.auth.stopAutoRefresh()
        clearStoredSupabaseSession()
        await supabase?.auth.signOut({ scope: 'local' }).catch(() => {})
        setSession(null)
        setAuthNotice('Sesi login telah berakhir. Silakan masuk kembali.')
        return false
      }
      setSyncError(msg)
      return false
    } finally {
      setLoading(false)
    }
  }, [storageMode])

  async function handleManualCloudSync() {
    if (syncing) return
    setSyncing(true)
    const ok = await loadData()
    setSyncing(false)
    if (ok) {
      showToast('Data tersinkron dengan cloud')
    }
  }

  useEffect(() => {
    if (!authChecked) return
    if (isSupabaseConfigured && !session && !forceLocalMode) return
    loadData()
  }, [authChecked, session, forceLocalMode, loadData])

  useEffect(() => {
    if (storageMode !== 'supabase' || !supabase) return

    const channel = supabase
      .channel('kkn-agenda-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'surat_masuk' }, () => {
        loadData()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'surat_keluar' }, () => {
        loadData()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'catatan_tinjauan' }, () => {
        loadData()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pengaturan_kkn' }, () => {
        loadData()
      })
      .subscribe()

    return () => {
      supabase?.removeChannel(channel)
    }
  }, [storageMode, loadData])

  const secretaryChoices = useMemo(() => {
    const list = [pengaturan.sekretaris_1_nama.trim(), pengaturan.sekretaris_2_nama.trim()].filter(
      Boolean,
    )
    return list.length > 0 ? Array.from(new Set(list)) : ['Sekretaris 1', 'Sekretaris 2']
  }, [pengaturan.sekretaris_1_nama, pengaturan.sekretaris_2_nama])

  useEffect(() => {
    if (!secretaryChoices.includes(activeSecretary)) {
      const fallback = secretaryChoices[0]
      setActiveSecretary(fallback)
      saveActiveSecretary(fallback)
    }
  }, [secretaryChoices, activeSecretary])

  function handleChangeSecretary(name: string) {
    setActiveSecretary(name)
    saveActiveSecretary(name)
    showToast(`Profil aktif diganti ke ${name}`)
  }

  const reviewCount = useMemo(() => {
    const m = suratMasuk.filter(
      (s) => s.status_tinjauan === 'perlu_tinjauan' || s.status_tinjauan === 'revisi',
    ).length
    const k = suratKeluar.filter(
      (s) => s.status_tinjauan === 'perlu_tinjauan' || s.status_tinjauan === 'revisi',
    ).length
    return m + k
  }, [suratMasuk, suratKeluar])

  const activeReviewSurat = useMemo(() => {
    if (!reviewTarget) return null
    if (reviewTarget.jenis === 'masuk') {
      return suratMasuk.find((s) => s.id === reviewTarget.id) ?? null
    }
    return suratKeluar.find((s) => s.id === reviewTarget.id) ?? null
  }, [reviewTarget, suratMasuk, suratKeluar])

  async function handleSaveSuratMasuk(input: SuratMasukInput, existingId?: string) {
    if (existingId) {
      await updateSuratMasuk(storageMode, existingId, input)
      showToast('Surat masuk diperbarui')
    } else {
      await createSuratMasuk(storageMode, input)
      showToast('Surat masuk dicatat')
    }
    await loadData()
  }

  async function handleDeleteSuratMasuk(item: SuratMasuk) {
    if (!window.confirm(`Hapus surat masuk "${item.perihal}" (${item.nomor_surat})?`)) return
    await deleteSuratMasuk(storageMode, item)
    if (reviewTarget?.jenis === 'masuk' && reviewTarget.id === item.id) {
      setReviewTarget(null)
    }
    showToast('Surat masuk dihapus')
    await loadData()
  }

  async function handleSaveSuratKeluarSingle(input: SuratKeluarInput, existingId?: string) {
    if (existingId) {
      await updateSuratKeluar(storageMode, existingId, input)
      showToast('Surat keluar diperbarui')
    } else {
      await createSuratKeluarBatch(storageMode, [input])
      showToast('Surat keluar dicatat')
    }
    await loadData()
  }

  async function handleSaveSuratKeluarBatch(items: SuratKeluarInput[]) {
    await createSuratKeluarBatch(storageMode, items)
    showToast(`${items.length} surat keluar dicatat`)
    await loadData()
  }

  async function handleDeleteSuratKeluar(item: SuratKeluar) {
    if (!window.confirm(`Hapus surat keluar "${item.perihal}" (${item.nomor_surat})?`)) return
    await deleteSuratKeluar(storageMode, item)
    if (reviewTarget?.jenis === 'keluar' && reviewTarget.id === item.id) {
      setReviewTarget(null)
    }
    showToast('Surat keluar dihapus')
    await loadData()
  }

  async function handleReviewAction(params: {
    jenis: JenisSurat
    suratId: string
    aksi: AksiTinjauan
    pesan: string
    nextStatus?: StatusTinjauan
  }) {
    await addCatatanTinjauan(storageMode, {
      jenis_surat: params.jenis,
      surat_id: params.suratId,
      penulis: activeSecretary,
      aksi: params.aksi,
      pesan: params.pesan,
      nextStatus: params.nextStatus,
    })
    showToast(
      params.aksi === 'setujui'
        ? 'Surat disetujui dan selesai'
        : params.aksi === 'minta_revisi'
          ? 'Permintaan revisi dikirim'
          : 'Catatan tinjauan disimpan',
    )
    await loadData()
  }

  async function handleAttachFileInReview(
    jenis: JenisSurat,
    suratId: string,
    uploaded: UploadedAttachment,
  ) {
    if (jenis === 'masuk') {
      await updateSuratMasuk(storageMode, suratId, uploaded)
    } else {
      await updateSuratKeluar(storageMode, suratId, uploaded)
    }
    showToast('Lampiran diperbarui')
    await loadData()
  }

  async function handleSavePengaturan(next: PengaturanKKN) {
    const saved = await savePengaturan(storageMode, next)
    setPengaturan(saved)
    showToast('Pengaturan disimpan')
  }

  function handleDownloadBackup() {
    const backup = createLocalBackup(pengaturan, suratMasuk, suratKeluar, catatanTinjauan)
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
    saveAs(blob, `Backup_Agenda_KKN_${pengaturan.kelompok}_${pengaturan.desa}.json`)
    showToast('Backup JSON diunduh')
  }

  async function handleImportBackup(data: BackupDataJSON) {
    await restoreLocalBackup(data)
    await loadData()
    showToast('Backup JSON dipulihkan')
  }

  async function handleClearLocalData() {
    clearAllLocalData()
    await loadData()
    showToast('Data lokal dikosongkan')
  }

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4] text-sm text-[#4B4B50]">
        Memuat buku agenda
      </div>
    )
  }

  if (isSupabaseConfigured && !session && !forceLocalMode) {
    return (
      <AuthGateModal
        isStandalone
        initialNotice={authNotice}
        onUseLocalMode={() => setForceLocalMode(true)}
      />
    )
  }

  const pageTitle =
    activeTab === 'masuk'
      ? 'Buku Agenda Surat Masuk'
      : activeTab === 'keluar'
        ? 'Buku Agenda Surat Keluar'
        : 'Antrean Tinjauan'

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between px-4 py-6">
      <div>
        {/* Brand wordmark */}
        <div className="px-2">
          <span className="block truncate text-[15px] font-semibold text-[#18181B]">
            Agenda KKN {pengaturan.tahun_kkn}
          </span>
        </div>

        {/* Navigasi utama */}
        <nav className="mt-8 space-y-1" aria-label="Menu utama">
          <p className="mb-2 px-2 text-[12px] text-[#4B4B50]">Agenda</p>

          <button
            type="button"
            onClick={() => {
              setActiveTab('masuk')
              setMobileMenuOpen(false)
            }}
            className={`flex h-9 w-full items-center justify-between rounded-lg px-2.5 text-[14px] transition-colors duration-150 ${
              activeTab === 'masuk'
                ? 'bg-[#EDF3F0] font-medium text-[#1B4332]'
                : 'text-[#18181B] hover:bg-[#F1EFEA]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Inbox strokeWidth={1.5} className="h-4 w-4 shrink-0" />
              Surat masuk
            </span>
            <span className="font-mono text-[12px] text-[#4B4B50] tabular-nums">
              {suratMasuk.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('keluar')
              setMobileMenuOpen(false)
            }}
            className={`flex h-9 w-full items-center justify-between rounded-lg px-2.5 text-[14px] transition-colors duration-150 ${
              activeTab === 'keluar'
                ? 'bg-[#EDF3F0] font-medium text-[#1B4332]'
                : 'text-[#18181B] hover:bg-[#F1EFEA]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Send strokeWidth={1.5} className="h-4 w-4 shrink-0" />
              Surat keluar
            </span>
            <span className="font-mono text-[12px] text-[#4B4B50] tabular-nums">
              {suratKeluar.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('tinjauan')
              setMobileMenuOpen(false)
            }}
            className={`flex h-9 w-full items-center justify-between rounded-lg px-2.5 text-[14px] transition-colors duration-150 ${
              activeTab === 'tinjauan'
                ? 'bg-[#EDF3F0] font-medium text-[#1B4332]'
                : 'text-[#18181B] hover:bg-[#F1EFEA]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <ClipboardCheck strokeWidth={1.5} className="h-4 w-4 shrink-0" />
              Tinjauan
            </span>
            <span
              className={`font-mono text-[12px] tabular-nums ${
                reviewCount > 0 ? 'font-medium text-[#1B4332]' : 'text-[#4B4B50]'
              }`}
            >
              {reviewCount}
            </span>
          </button>
        </nav>

        {/* Dokumen & Pengaturan */}
        <div className="mt-6 space-y-1">
          <p className="mb-2 px-2 text-[12px] text-[#4B4B50]">Kelola</p>

          <button
            type="button"
            onClick={() => {
              setShowExportModal(true)
              setMobileMenuOpen(false)
            }}
            className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[14px] text-[#18181B] transition-colors duration-150 hover:bg-[#F1EFEA]"
          >
            <FileDown strokeWidth={1.5} className="h-4 w-4 shrink-0 text-[#4B4B50]" />
            Export PDF &amp; Excel
          </button>

          <button
            type="button"
            onClick={() => {
              setShowSettingsModal(true)
              setMobileMenuOpen(false)
            }}
            className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[14px] text-[#18181B] transition-colors duration-150 hover:bg-[#F1EFEA]"
          >
            <Settings strokeWidth={1.5} className="h-4 w-4 shrink-0 text-[#4B4B50]" />
            Pengaturan
          </button>

          <button
            type="button"
            disabled={syncing}
            onClick={() => {
              setMobileMenuOpen(false)
              if (storageMode === 'supabase') {
                handleManualCloudSync()
              } else {
                setShowCloudGuideModal(true)
              }
            }}
            className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[14px] text-[#18181B] transition-colors duration-150 hover:bg-[#F1EFEA] disabled:opacity-60"
          >
            {storageMode === 'supabase' ? (
              <Cloud strokeWidth={1.5} className="h-4 w-4 shrink-0 text-[#1B4332]" />
            ) : (
              <CloudOff strokeWidth={1.5} className="h-4 w-4 shrink-0 text-[#4B4B50]" />
            )}
            {storageMode === 'supabase'
              ? syncing
                ? 'Menyinkronkan'
                : 'Sinkronisasi cloud'
              : 'Mode lokal'}
          </button>

          {storageMode === 'supabase' && supabase && (
            <button
              type="button"
              onClick={async () => {
                await supabase?.auth.stopAutoRefresh()
                await supabase?.auth.signOut({ scope: 'local' }).catch(() => {})
                clearStoredSupabaseSession()
                setSession(null)
              }}
              className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[14px] text-[#4B4B50] transition-colors duration-150 hover:bg-[#F1EFEA] hover:text-[#18181B]"
            >
              <LogOut strokeWidth={1.5} className="h-4 w-4 shrink-0" />
              Keluar akun
            </button>
          )}
        </div>
      </div>

      {/* Footer Sidebar: Sekretaris aktif & identitas posko */}
      <div className="space-y-3 border-t border-[#18181B]/10 pt-4">
        <div>
          <label
            htmlFor="active-secretary-select"
            className="mb-1.5 block px-1 text-[12px] text-[#4B4B50]"
          >
            Petugas aktif
          </label>
          <select
            id="active-secretary-select"
            value={activeSecretary}
            onChange={(e) => handleChangeSecretary(e.target.value)}
            aria-label="Pilih profil sekretaris aktif"
            className="h-9 w-full rounded-lg border border-[#18181B]/12 bg-white px-2.5 text-[13px] font-medium text-[#18181B] focus:border-[#1B4332] focus:outline-none"
          >
            {secretaryChoices.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="px-1 text-[12px] leading-relaxed text-[#4B4B50]">
          <p className="font-medium text-[#18181B]">
            Desa {pengaturan.desa}, {pengaturan.kecamatan}
          </p>
          <p>{pengaturan.perguruan_tinggi}</p>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-[#F8F7F4] text-[#18181B]">
      {/* Sidebar Desktop */}
      <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 border-r border-[#18181B]/10 bg-[#F8F7F4] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#18181B]/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-[264px] flex-col border-r border-[#18181B]/10 bg-[#F8F7F4]">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#4B4B50] hover:bg-[#F1EFEA]"
              aria-label="Tutup menu"
            >
              <X strokeWidth={1.5} className="h-4 w-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Topbar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#18181B]/10 bg-[#F8F7F4] px-4 lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#18181B]/12 bg-white text-[#18181B]"
              aria-label="Buka menu"
            >
              <Menu strokeWidth={1.5} className="h-4 w-4" />
            </button>
            <span className="text-[15px] font-semibold text-[#18181B]">
              Agenda KKN {pengaturan.kelompok}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#18181B]/15 bg-white px-3 text-[13px] font-medium text-[#18181B]"
          >
            <FileDown strokeWidth={1.5} className="h-4 w-4" />
            Export
          </button>
        </header>

        <main className="animate-fade-rise mx-auto w-full max-w-[1360px] flex-1 space-y-6 px-4 py-6 sm:px-8 sm:py-8">
          {/* Page Header */}
          <div className="flex flex-col gap-4 border-b border-[#18181B]/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-[24px] leading-tight font-medium tracking-[-0.015em] text-[#18181B] sm:text-[28px]">
                {pageTitle}
              </h1>
              <p className="mt-1.5 text-[14px] text-[#4B4B50]">
                Kelompok {pengaturan.kelompok}, Desa {pengaturan.desa}, Kecamatan{' '}
                {pengaturan.kecamatan}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowExportModal(true)}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#18181B]/15 bg-white px-4 text-[13px] font-medium text-[#18181B] transition-colors duration-150 hover:bg-[#F1EFEA]"
              >
                <FileDown strokeWidth={1.5} className="h-4 w-4 text-[#4B4B50]" />
                Export PDF &amp; Excel
              </button>
            </div>
          </div>

          {syncError && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#18181B]/15 bg-white px-4 py-3 text-[13px] text-[#18181B]">
              <span>{syncError}</span>
              <button
                type="button"
                onClick={loadData}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#18181B]/15 px-3 font-medium hover:bg-[#F1EFEA]"
              >
                <RefreshCw strokeWidth={1.5} className="h-3.5 w-3.5" />
                Muat ulang
              </button>
            </div>
          )}

          {/* Ringkasan Angka */}
          <DashboardSummary
            suratMasuk={suratMasuk}
            suratKeluar={suratKeluar}
            pengaturan={pengaturan}
            onGoMasuk={() => setActiveTab('masuk')}
            onGoKeluar={() => setActiveTab('keluar')}
            onSelectReviewQueue={() => setActiveTab('tinjauan')}
            onQuickCreateKeluar={() => {
              setActiveTab('keluar')
              setKeluarFormState({ open: true, editing: null, duplicateFrom: null })
            }}
          />

          {/* Konten Utama */}
          {loading ? (
            <div className="rounded-xl border border-[#18181B]/10 bg-white px-6 py-12 text-center text-sm text-[#4B4B50]">
              Memuat buku agenda
            </div>
          ) : activeTab === 'masuk' ? (
            <SuratMasukSection
              items={suratMasuk}
              catatanList={catatanTinjauan}
              searchQuery={searchMasuk}
              statusFilter={statusFilterMasuk}
              onSearchChange={setSearchMasuk}
              onStatusFilterChange={setStatusFilterMasuk}
              onAdd={() => setMasukFormState({ open: true, editing: null })}
              onEdit={(item) => setMasukFormState({ open: true, editing: item })}
              onDelete={handleDeleteSuratMasuk}
              onReview={(item) => setReviewTarget({ jenis: 'masuk', id: item.id })}
            />
          ) : activeTab === 'keluar' ? (
            <SuratKeluarSection
              items={suratKeluar}
              catatanList={catatanTinjauan}
              searchQuery={searchKeluar}
              statusFilter={statusFilterKeluar}
              onSearchChange={setSearchKeluar}
              onStatusFilterChange={setStatusFilterKeluar}
              onAdd={() => setKeluarFormState({ open: true, editing: null, duplicateFrom: null })}
              onEdit={(item) =>
                setKeluarFormState({ open: true, editing: item, duplicateFrom: null })
              }
              onDuplicate={(item) =>
                setKeluarFormState({ open: true, editing: null, duplicateFrom: item })
              }
              onDelete={handleDeleteSuratKeluar}
              onReview={(item) => setReviewTarget({ jenis: 'keluar', id: item.id })}
            />
          ) : (
            <ReviewQueueSection
              suratMasuk={suratMasuk}
              suratKeluar={suratKeluar}
              catatanList={catatanTinjauan}
              onOpenReview={(jenis, item) => setReviewTarget({ jenis, id: item.id })}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      {masukFormState.open && (
        <SuratMasukFormModal
          initialData={masukFormState.editing}
          activeSecretary={activeSecretary}
          storageMode={storageMode}
          onClose={() => setMasukFormState({ open: false, editing: null })}
          onSubmit={handleSaveSuratMasuk}
        />
      )}

      {keluarFormState.open && (
        <SuratKeluarFormModal
          initialData={keluarFormState.editing}
          duplicateFrom={keluarFormState.duplicateFrom}
          existingList={suratKeluar}
          pengaturan={pengaturan}
          activeSecretary={activeSecretary}
          storageMode={storageMode}
          onClose={() => setKeluarFormState({ open: false, editing: null, duplicateFrom: null })}
          onSubmitSingle={handleSaveSuratKeluarSingle}
          onSubmitBatch={handleSaveSuratKeluarBatch}
        />
      )}

      {reviewTarget && activeReviewSurat && (
        <ReviewDrawer
          jenis={reviewTarget.jenis}
          surat={activeReviewSurat}
          catatanList={catatanTinjauan}
          activeSecretary={activeSecretary}
          storageMode={storageMode}
          onClose={() => setReviewTarget(null)}
          onSubmitReviewAction={handleReviewAction}
          onAttachFile={handleAttachFileInReview}
        />
      )}

      {showExportModal && (
        <ExportAgendaModal
          suratMasuk={suratMasuk}
          suratKeluar={suratKeluar}
          pengaturan={pengaturan}
          onClose={() => setShowExportModal(false)}
          onExportSuccess={(msg) => showToast(msg)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          pengaturan={pengaturan}
          storageMode={storageMode}
          onClose={() => setShowSettingsModal(false)}
          onSave={handleSavePengaturan}
          onDownloadBackup={handleDownloadBackup}
          onImportBackup={handleImportBackup}
          onClearLocalData={handleClearLocalData}
        />
      )}

      {showCloudGuideModal && (
        <AuthGateModal
          onClose={() => setShowCloudGuideModal(false)}
          onUseLocalMode={
            isSupabaseConfigured
              ? () => {
                  setForceLocalMode(true)
                  setShowCloudGuideModal(false)
                }
              : undefined
          }
        />
      )}

      {/* Notifikasi Toast */}
      {toast && (
        <div
          role="status"
          className="fixed right-5 bottom-5 z-50 flex items-center gap-2 rounded-lg bg-[#18181B] px-4 py-2.5 text-[13px] font-medium text-white shadow-lg"
        >
          <Check strokeWidth={1.75} className="h-4 w-4 text-white" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}

export default App
