import type { StatusTinjauan, SuratKeluar, SuratKeluarInput, LampiranTipe } from '../types/surat'

const ROMAN_MONTHS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'] as const

export function toRomanMonth(month1Based: number): string {
  if (month1Based < 1 || month1Based > 12) return 'I'
  return ROMAN_MONTHS[month1Based - 1]
}

export function extractLeadingNumber(nomorSurat: string): number | null {
  const match = nomorSurat.trim().match(/^0*(\d+)/)
  if (!match) return null
  const parsed = Number.parseInt(match[1], 10)
  return Number.isNaN(parsed) ? null : parsed
}

export function getNextNomorUrut(suratKeluarList: Pick<SuratKeluar, 'nomor_urut' | 'nomor_surat'>[]): number {
  let maxUrut = 0
  for (const item of suratKeluarList) {
    if (typeof item.nomor_urut === 'number' && item.nomor_urut > maxUrut) {
      maxUrut = item.nomor_urut
    }
    const fromNomor = extractLeadingNumber(item.nomor_surat)
    if (fromNomor !== null && fromNomor > maxUrut) {
      maxUrut = fromNomor
    }
  }
  return maxUrut + 1
}

export interface GenerateNomorParams {
  nomorUrut: number
  tanggalSurat: string // YYYY-MM-DD
  template: string
  kode?: string
}

export function generateNomorSurat({
  nomorUrut,
  tanggalSurat,
  template,
  kode = '',
}: GenerateNomorParams): string {
  const safeUrut = Math.max(1, Math.floor(nomorUrut))
  const parts = tanggalSurat.slice(0, 10).split('-')
  const now = new Date()
  const year = parts[0] && /^\d{4}$/.test(parts[0]) ? parts[0] : String(now.getFullYear())
  const monthNum = parts[1] ? Number.parseInt(parts[1], 10) : now.getMonth() + 1
  const validMonth = monthNum >= 1 && monthNum <= 12 ? monthNum : now.getMonth() + 1

  const no3 = String(safeUrut).padStart(3, '0')
  const no2 = String(safeUrut).padStart(2, '0')
  const noRaw = String(safeUrut)
  const bulan2 = String(validMonth).padStart(2, '0')
  const bulanRomawi = toRomanMonth(validMonth)
  const cleanKode = kode.trim().toUpperCase()

  const activeTemplate = template.trim() || '{NO}/KKN26-UNSIL/{BULAN_ROMAWI}/{TAHUN}'

  let result = activeTemplate
    .replace(/\{NO\}/g, no3)
    .replace(/\{NO2\}/g, no2)
    .replace(/\{NO_RAW\}/g, noRaw)
    .replace(/\{KODE\}/g, cleanKode)
    .replace(/\{BULAN_ROMAWI\}/g, bulanRomawi)
    .replace(/\{BULAN\}/g, bulan2)
    .replace(/\{TAHUN\}/g, year)

  // Rapikan double slash bila token {KODE} dikosongkan
  result = result.replace(/\/{2,}/g, '/').replace(/^\/|\/$/g, '')
  return result
}

export function isDuplicateNomorSurat(
  nomorSurat: string,
  existingList: Pick<SuratKeluar, 'id' | 'nomor_surat'>[],
  excludeId?: string,
): boolean {
  const normalized = nomorSurat.trim().toLowerCase()
  if (!normalized) return false
  return existingList.some(
    (item) => item.id !== excludeId && item.nomor_surat.trim().toLowerCase() === normalized,
  )
}

export function parseMultiTujuan(rawText: string): string[] {
  return rawText
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:\d+[.)]\s*|[-*•]\s*)/, '').trim())
    .filter((line) => line.length > 0)
}

export interface MultiTujuanBatchParams {
  tujuanList: string[]
  modeNomor: 'berurutan' | 'sama'
  startingNomorUrut: number
  nomorSuratJikaSama: string
  template: string
  kode?: string
  tanggal_surat: string
  perihal: string
  penanggung_jawab: string
  keterangan: string
  status_tinjauan: StatusTinjauan
  dibuat_oleh: string
  lampiran_path?: string | null
  lampiran_nama?: string | null
  lampiran_tipe?: LampiranTipe | null
}

export function buildMultiTujuanEntries(params: MultiTujuanBatchParams): SuratKeluarInput[] {
  const {
    tujuanList,
    modeNomor,
    startingNomorUrut,
    nomorSuratJikaSama,
    template,
    kode,
    tanggal_surat,
    perihal,
    penanggung_jawab,
    keterangan,
    status_tinjauan,
    dibuat_oleh,
    lampiran_path = null,
    lampiran_nama = null,
    lampiran_tipe = null,
  } = params

  return tujuanList.map((tujuan, index) => {
    const nomorUrut = modeNomor === 'berurutan' ? startingNomorUrut + index : startingNomorUrut
    const nomorSurat =
      modeNomor === 'berurutan'
        ? generateNomorSurat({
            nomorUrut,
            tanggalSurat: tanggal_surat,
            template,
            kode,
          })
        : nomorSuratJikaSama.trim() ||
          generateNomorSurat({
            nomorUrut: startingNomorUrut,
            tanggalSurat: tanggal_surat,
            template,
            kode,
          })

    return {
      nomor_urut: nomorUrut,
      tanggal_surat,
      nomor_surat: nomorSurat,
      tujuan_surat: tujuan,
      perihal: perihal.trim(),
      penanggung_jawab: penanggung_jawab.trim(),
      keterangan: keterangan.trim(),
      status_tinjauan,
      dibuat_oleh,
      lampiran_path,
      lampiran_nama,
      lampiran_tipe,
    }
  })
}
