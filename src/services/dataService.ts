import { supabase } from '../lib/supabase'
import {
  DEFAULT_PENGATURAN_KKN,
  type AksiTinjauan,
  type BackupDataJSON,
  type CatatanTinjauan,
  type JenisSurat,
  type LampiranTipe,
  type PengaturanKKN,
  type StatusTinjauan,
  type SuratKeluar,
  type SuratKeluarInput,
  type SuratMasuk,
  type SuratMasukInput,
} from '../types/surat'

const STORAGE_BUCKET = 'lampiran-surat'

const LOCAL_KEYS = {
  INITIALIZED: 'kkn26_agenda_initialized_v1',
  PENGATURAN: 'kkn26_agenda_pengaturan_v1',
  SURAT_MASUK: 'kkn26_agenda_surat_masuk_v1',
  SURAT_KELUAR: 'kkn26_agenda_surat_keluar_v1',
  CATATAN: 'kkn26_agenda_catatan_v1',
  ACTIVE_PROFILE: 'kkn26_agenda_active_secretary_v1',
} as const

export type StorageMode = 'supabase' | 'local'

export interface UploadedAttachment {
  lampiran_path: string
  lampiran_nama: string
  lampiran_tipe: LampiranTipe
}

function generateLocalId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function detectLampiranTipe(fileName: string, mimeType = ''): LampiranTipe {
  const lower = fileName.toLowerCase()
  if (mimeType === 'application/pdf' || lower.endsWith('.pdf')) return 'pdf'
  if (
    mimeType.startsWith('image/') ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.png') ||
    lower.endsWith('.webp')
  ) {
    return 'image'
  }
  return 'doc'
}

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeLocalJson<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value))
}

function ensureLocalSeedData(): void {
  if (typeof localStorage === 'undefined') return
  if (localStorage.getItem(LOCAL_KEYS.INITIALIZED)) return

  const now = new Date().toISOString()

  const sampleMasuk: SuratMasuk[] = [
    {
      id: generateLocalId(),
      tanggal_diterima: '2026-07-06',
      nomor_surat: '005/42/Ds-Lkj/VII/2026',
      tanggal_surat: '2026-07-05',
      asal_surat: 'Pemerintah Desa Lengkongjaya',
      perihal: 'Undangan Rapat Koordinasi Penerimaan Mahasiswa KKN Unsil',
      keterangan: 'Dihadiri Koordinator Desa & Sekretaris',
      status_tinjauan: 'selesai',
      lampiran_path: null,
      lampiran_nama: null,
      lampiran_tipe: null,
      dibuat_oleh: 'Sekretaris 1',
      ditinjau_oleh: 'Sekretaris 2',
      created_at: now,
      updated_at: now,
    },
    {
      id: generateLocalId(),
      tanggal_diterima: '2026-07-10',
      nomor_surat: '400/118/Kec-Cgl/VII/2026',
      tanggal_surat: '2026-07-09',
      asal_surat: 'Kecamatan Cigalontang',
      perihal: 'Pemberitahuan Jadwal Monitoring Program Kerja KKN',
      keterangan: 'Perlu disiapkan berkas progres proker',
      status_tinjauan: 'perlu_tinjauan',
      lampiran_path: null,
      lampiran_nama: null,
      lampiran_tipe: null,
      dibuat_oleh: 'Sekretaris 1',
      ditinjau_oleh: null,
      created_at: now,
      updated_at: now,
    },
  ]

  const sampleKeluarId1 = generateLocalId()
  const sampleKeluarId2 = generateLocalId()

  const sampleKeluar: SuratKeluar[] = [
    {
      id: sampleKeluarId1,
      nomor_urut: 1,
      tanggal_surat: '2026-07-07',
      nomor_surat: '001/KKN26-UNSIL/VII/2026',
      tujuan_surat: 'Kepala Desa Lengkongjaya',
      perihal: 'Permohonan Izin Pelaksanaan Kegiatan KKN Kelompok 26',
      penanggung_jawab: 'Koordinator Desa',
      keterangan: 'Sudah diterima & distempel desa',
      status_tinjauan: 'selesai',
      lampiran_path: null,
      lampiran_nama: null,
      lampiran_tipe: null,
      dibuat_oleh: 'Sekretaris 1',
      ditinjau_oleh: 'Sekretaris 2',
      created_at: now,
      updated_at: now,
    },
    {
      id: sampleKeluarId2,
      nomor_urut: 2,
      tanggal_surat: '2026-07-12',
      nomor_surat: '002/KKN26-UNSIL/VII/2026',
      tujuan_surat: 'Ketua Karang Taruna Desa Lengkongjaya',
      perihal: 'Undangan Sosialisasi Program Kerja & Lokakarya Awal',
      penanggung_jawab: 'Divisi Acara',
      keterangan: 'Menunggu pengecekan format tanggal di lampiran',
      status_tinjauan: 'perlu_tinjauan',
      lampiran_path: null,
      lampiran_nama: null,
      lampiran_tipe: null,
      dibuat_oleh: 'Sekretaris 2',
      ditinjau_oleh: null,
      created_at: now,
      updated_at: now,
    },
  ]

  const sampleCatatan: CatatanTinjauan[] = [
    {
      id: generateLocalId(),
      jenis_surat: 'keluar',
      surat_id: sampleKeluarId2,
      penulis: 'Sekretaris 2',
      aksi: 'komentar',
      pesan: 'Sudah saya input draft undangan ke Karang Taruna. Mohon dicek lagi nomor surat dan jadwal acaranya ya.',
      created_at: now,
    },
  ]

  writeLocalJson(LOCAL_KEYS.PENGATURAN, DEFAULT_PENGATURAN_KKN)
  writeLocalJson(LOCAL_KEYS.SURAT_MASUK, sampleMasuk)
  writeLocalJson(LOCAL_KEYS.SURAT_KELUAR, sampleKeluar)
  writeLocalJson(LOCAL_KEYS.CATATAN, sampleCatatan)
  localStorage.setItem(LOCAL_KEYS.INITIALIZED, '1')
}

export function getSavedActiveSecretary(defaultName = 'Sekretaris 1'): string {
  if (typeof localStorage === 'undefined') return defaultName
  return localStorage.getItem(LOCAL_KEYS.ACTIVE_PROFILE) || defaultName
}

export function saveActiveSecretary(name: string): void {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(LOCAL_KEYS.ACTIVE_PROFILE, name)
}

export async function fetchAllData(mode: StorageMode): Promise<{
  pengaturan: PengaturanKKN
  suratMasuk: SuratMasuk[]
  suratKeluar: SuratKeluar[]
  catatanTinjauan: CatatanTinjauan[]
}> {
  if (mode === 'supabase' && supabase) {
    const [pengaturanRes, masukRes, keluarRes, catatanRes] = await Promise.all([
      supabase.from('pengaturan_kkn').select('*').eq('id', 1).maybeSingle(),
      supabase
        .from('surat_masuk')
        .select('*')
        .order('tanggal_diterima', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase
        .from('surat_keluar')
        .select('*')
        .order('tanggal_surat', { ascending: false })
        .order('nomor_urut', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase.from('catatan_tinjauan').select('*').order('created_at', { ascending: true }),
    ])

    if (pengaturanRes.error) throw new Error(pengaturanRes.error.message)
    if (masukRes.error) throw new Error(masukRes.error.message)
    if (keluarRes.error) throw new Error(keluarRes.error.message)
    if (catatanRes.error) throw new Error(catatanRes.error.message)

    return {
      pengaturan: (pengaturanRes.data as PengaturanKKN | null) ?? DEFAULT_PENGATURAN_KKN,
      suratMasuk: (masukRes.data as SuratMasuk[]) ?? [],
      suratKeluar: (keluarRes.data as SuratKeluar[]) ?? [],
      catatanTinjauan: (catatanRes.data as CatatanTinjauan[]) ?? [],
    }
  }

  ensureLocalSeedData()
  return {
    pengaturan: readLocalJson<PengaturanKKN>(LOCAL_KEYS.PENGATURAN, DEFAULT_PENGATURAN_KKN),
    suratMasuk: readLocalJson<SuratMasuk[]>(LOCAL_KEYS.SURAT_MASUK, []),
    suratKeluar: readLocalJson<SuratKeluar[]>(LOCAL_KEYS.SURAT_KELUAR, []),
    catatanTinjauan: readLocalJson<CatatanTinjauan[]>(LOCAL_KEYS.CATATAN, []),
  }
}

export async function savePengaturan(
  mode: StorageMode,
  pengaturan: PengaturanKKN,
): Promise<PengaturanKKN> {
  const payload = { ...pengaturan, id: 1, updated_at: new Date().toISOString() }
  if (mode === 'supabase' && supabase) {
    const { data, error } = await supabase
      .from('pengaturan_kkn')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .single()
    if (error) throw new Error(error.message)
    return data as PengaturanKKN
  }

  writeLocalJson(LOCAL_KEYS.PENGATURAN, payload)
  return payload
}

export async function uploadLampiran(
  mode: StorageMode,
  jenis: JenisSurat,
  file: File,
): Promise<UploadedAttachment> {
  const tipe = detectLampiranTipe(file.name, file.type)

  if (mode === 'supabase' && supabase) {
    const maxBytes = 10 * 1024 * 1024
    if (file.size > maxBytes) {
      throw new Error('Ukuran file maksimal 10 MB untuk penyimpanan cloud.')
    }
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const path = `${jenis}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`
    const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file, {
      cacheControl: '3600',
      upsert: false,
    })
    if (error) throw new Error(`Gagal mengunggah lampiran: ${error.message}`)
    return {
      lampiran_path: path,
      lampiran_nama: file.name,
      lampiran_tipe: tipe,
    }
  }

  // Mode Lokal: simpan sebagai Data URL (dibatasi 2.5 MB agar aman untuk quota localStorage)
  const maxLocalBytes = 2.5 * 1024 * 1024
  if (file.size > maxLocalBytes) {
    throw new Error(
      'Di Mode Lokal, ukuran file dibatasi maksimal 2,5 MB. Hubungkan ke Supabase untuk unggah hingga 10 MB.',
    )
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Gagal membaca file lampiran.'))
    reader.readAsDataURL(file)
  })

  return {
    lampiran_path: dataUrl,
    lampiran_nama: file.name,
    lampiran_tipe: tipe,
  }
}

export async function resolveLampiranPreviewUrl(
  mode: StorageMode,
  lampiranPath: string | null,
): Promise<string | null> {
  if (!lampiranPath) return null
  if (lampiranPath.startsWith('data:') || lampiranPath.startsWith('http')) {
    return lampiranPath
  }
  if (mode === 'supabase' && supabase) {
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(lampiranPath, 3600)
    if (error) throw new Error(`Gagal memuat pratinjau file: ${error.message}`)
    return data.signedUrl
  }
  return null
}

export async function removeLampiranStorage(
  mode: StorageMode,
  lampiranPath: string | null,
): Promise<void> {
  if (!lampiranPath || lampiranPath.startsWith('data:')) return
  if (mode === 'supabase' && supabase) {
    await supabase.storage.from(STORAGE_BUCKET).remove([lampiranPath])
  }
}

// ======================= SURAT MASUK CRUD =======================

export async function createSuratMasuk(
  mode: StorageMode,
  input: SuratMasukInput,
): Promise<SuratMasuk> {
  if (mode === 'supabase' && supabase) {
    const { data, error } = await supabase
      .from('surat_masuk')
      .insert(input)
      .select()
      .single()
    if (error) throw new Error(error.message)
    return data as SuratMasuk
  }

  const now = new Date().toISOString()
  const record: SuratMasuk = {
    id: generateLocalId(),
    tanggal_diterima: input.tanggal_diterima,
    nomor_surat: input.nomor_surat,
    tanggal_surat: input.tanggal_surat,
    asal_surat: input.asal_surat,
    perihal: input.perihal,
    keterangan: input.keterangan,
    status_tinjauan: input.status_tinjauan,
    lampiran_path: input.lampiran_path ?? null,
    lampiran_nama: input.lampiran_nama ?? null,
    lampiran_tipe: input.lampiran_tipe ?? null,
    dibuat_oleh: input.dibuat_oleh,
    ditinjau_oleh: null,
    created_at: now,
    updated_at: now,
  }
  const existing = readLocalJson<SuratMasuk[]>(LOCAL_KEYS.SURAT_MASUK, [])
  writeLocalJson(LOCAL_KEYS.SURAT_MASUK, [record, ...existing])
  return record
}

export async function updateSuratMasuk(
  mode: StorageMode,
  id: string,
  patch: Partial<SuratMasuk>,
): Promise<SuratMasuk> {
  if (mode === 'supabase' && supabase) {
    const { data, error } = await supabase
      .from('surat_masuk')
      .update(patch)
      .eq('id', id)
      .select()
      .single()
    if (error) throw new Error(error.message)
    return data as SuratMasuk
  }

  const existing = readLocalJson<SuratMasuk[]>(LOCAL_KEYS.SURAT_MASUK, [])
  let updated: SuratMasuk | null = null
  const next = existing.map((item) => {
    if (item.id === id) {
      updated = { ...item, ...patch, updated_at: new Date().toISOString() }
      return updated
    }
    return item
  })
  if (!updated) throw new Error('Data surat masuk tidak ditemukan.')
  writeLocalJson(LOCAL_KEYS.SURAT_MASUK, next)
  return updated
}

export async function deleteSuratMasuk(mode: StorageMode, item: SuratMasuk): Promise<void> {
  if (item.lampiran_path) {
    await removeLampiranStorage(mode, item.lampiran_path).catch(() => {})
  }

  if (mode === 'supabase' && supabase) {
    await supabase
      .from('catatan_tinjauan')
      .delete()
      .eq('jenis_surat', 'masuk')
      .eq('surat_id', item.id)
    const { error } = await supabase.from('surat_masuk').delete().eq('id', item.id)
    if (error) throw new Error(error.message)
    return
  }

  const existing = readLocalJson<SuratMasuk[]>(LOCAL_KEYS.SURAT_MASUK, [])
  writeLocalJson(
    LOCAL_KEYS.SURAT_MASUK,
    existing.filter((x) => x.id !== item.id),
  )
  const catatan = readLocalJson<CatatanTinjauan[]>(LOCAL_KEYS.CATATAN, [])
  writeLocalJson(
    LOCAL_KEYS.CATATAN,
    catatan.filter((c) => !(c.jenis_surat === 'masuk' && c.surat_id === item.id)),
  )
}

// ======================= SURAT KELUAR CRUD =======================

export async function createSuratKeluarBatch(
  mode: StorageMode,
  inputs: SuratKeluarInput[],
): Promise<SuratKeluar[]> {
  if (inputs.length === 0) return []

  if (mode === 'supabase' && supabase) {
    const { data, error } = await supabase
      .from('surat_keluar')
      .insert(inputs)
      .select()
    if (error) throw new Error(error.message)
    return (data as SuratKeluar[]) ?? []
  }

  const now = new Date().toISOString()
  const records: SuratKeluar[] = inputs.map((input) => ({
    id: generateLocalId(),
    nomor_urut: input.nomor_urut,
    tanggal_surat: input.tanggal_surat,
    nomor_surat: input.nomor_surat,
    tujuan_surat: input.tujuan_surat,
    perihal: input.perihal,
    penanggung_jawab: input.penanggung_jawab,
    keterangan: input.keterangan,
    status_tinjauan: input.status_tinjauan,
    lampiran_path: input.lampiran_path ?? null,
    lampiran_nama: input.lampiran_nama ?? null,
    lampiran_tipe: input.lampiran_tipe ?? null,
    dibuat_oleh: input.dibuat_oleh,
    ditinjau_oleh: null,
    created_at: now,
    updated_at: now,
  }))

  const existing = readLocalJson<SuratKeluar[]>(LOCAL_KEYS.SURAT_KELUAR, [])
  writeLocalJson(LOCAL_KEYS.SURAT_KELUAR, [...records, ...existing])
  return records
}

export async function updateSuratKeluar(
  mode: StorageMode,
  id: string,
  patch: Partial<SuratKeluar>,
): Promise<SuratKeluar> {
  if (mode === 'supabase' && supabase) {
    const { data, error } = await supabase
      .from('surat_keluar')
      .update(patch)
      .eq('id', id)
      .select()
      .single()
    if (error) throw new Error(error.message)
    return data as SuratKeluar
  }

  const existing = readLocalJson<SuratKeluar[]>(LOCAL_KEYS.SURAT_KELUAR, [])
  let updated: SuratKeluar | null = null
  const next = existing.map((item) => {
    if (item.id === id) {
      updated = { ...item, ...patch, updated_at: new Date().toISOString() }
      return updated
    }
    return item
  })
  if (!updated) throw new Error('Data surat keluar tidak ditemukan.')
  writeLocalJson(LOCAL_KEYS.SURAT_KELUAR, next)
  return updated
}

export async function deleteSuratKeluar(mode: StorageMode, item: SuratKeluar): Promise<void> {
  if (item.lampiran_path) {
    await removeLampiranStorage(mode, item.lampiran_path).catch(() => {})
  }

  if (mode === 'supabase' && supabase) {
    await supabase
      .from('catatan_tinjauan')
      .delete()
      .eq('jenis_surat', 'keluar')
      .eq('surat_id', item.id)
    const { error } = await supabase.from('surat_keluar').delete().eq('id', item.id)
    if (error) throw new Error(error.message)
    return
  }

  const existing = readLocalJson<SuratKeluar[]>(LOCAL_KEYS.SURAT_KELUAR, [])
  writeLocalJson(
    LOCAL_KEYS.SURAT_KELUAR,
    existing.filter((x) => x.id !== item.id),
  )
  const catatan = readLocalJson<CatatanTinjauan[]>(LOCAL_KEYS.CATATAN, [])
  writeLocalJson(
    LOCAL_KEYS.CATATAN,
    catatan.filter((c) => !(c.jenis_surat === 'keluar' && c.surat_id === item.id)),
  )
}

// ======================= TINJAUAN & CATATAN =======================

export async function addCatatanTinjauan(
  mode: StorageMode,
  params: {
    jenis_surat: JenisSurat
    surat_id: string
    penulis: string
    aksi: AksiTinjauan
    pesan: string
    nextStatus?: StatusTinjauan
  },
): Promise<CatatanTinjauan> {
  const { jenis_surat, surat_id, penulis, aksi, pesan, nextStatus } = params

  if (nextStatus) {
    const patch = {
      status_tinjauan: nextStatus,
      ...(aksi === 'setujui' ? { ditinjau_oleh: penulis } : {}),
    }
    if (jenis_surat === 'masuk') {
      await updateSuratMasuk(mode, surat_id, patch)
    } else {
      await updateSuratKeluar(mode, surat_id, patch)
    }
  }

  if (mode === 'supabase' && supabase) {
    const { data, error } = await supabase
      .from('catatan_tinjauan')
      .insert({
        jenis_surat,
        surat_id,
        penulis,
        aksi,
        pesan,
      })
      .select()
      .single()
    if (error) throw new Error(error.message)
    return data as CatatanTinjauan
  }

  const record: CatatanTinjauan = {
    id: generateLocalId(),
    jenis_surat,
    surat_id,
    penulis,
    aksi,
    pesan,
    created_at: new Date().toISOString(),
  }
  const existing = readLocalJson<CatatanTinjauan[]>(LOCAL_KEYS.CATATAN, [])
  writeLocalJson(LOCAL_KEYS.CATATAN, [...existing, record])
  return record
}

// ======================= BACKUP & RESTORE JSON =======================

export function createLocalBackup(
  pengaturan: PengaturanKKN,
  suratMasuk: SuratMasuk[],
  suratKeluar: SuratKeluar[],
  catatanTinjauan: CatatanTinjauan[],
): BackupDataJSON {
  return {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    pengaturan,
    suratMasuk,
    suratKeluar,
    catatanTinjauan,
  }
}

export async function restoreLocalBackup(data: BackupDataJSON): Promise<void> {
  if (!data || !Array.isArray(data.suratMasuk) || !Array.isArray(data.suratKeluar)) {
    throw new Error('Format file backup JSON tidak valid.')
  }
  writeLocalJson(LOCAL_KEYS.PENGATURAN, { ...DEFAULT_PENGATURAN_KKN, ...(data.pengaturan ?? {}), id: 1 })
  writeLocalJson(LOCAL_KEYS.SURAT_MASUK, data.suratMasuk)
  writeLocalJson(LOCAL_KEYS.SURAT_KELUAR, data.suratKeluar)
  writeLocalJson(LOCAL_KEYS.CATATAN, Array.isArray(data.catatanTinjauan) ? data.catatanTinjauan : [])
  localStorage.setItem(LOCAL_KEYS.INITIALIZED, '1')
}

export function clearAllLocalData(): void {
  writeLocalJson(LOCAL_KEYS.SURAT_MASUK, [])
  writeLocalJson(LOCAL_KEYS.SURAT_KELUAR, [])
  writeLocalJson(LOCAL_KEYS.CATATAN, [])
  localStorage.setItem(LOCAL_KEYS.INITIALIZED, '1')
}
