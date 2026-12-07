import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PENGATURAN_KKN,
  type ExportOptions,
  type SuratKeluar,
  type SuratMasuk,
} from '../../types/surat'
import { createAgendaWorkbook } from '../exportExcel'
import { createAgendaPdf } from '../exportPdf'

const SAMPLE_MASUK: SuratMasuk[] = [
  {
    id: 'm1',
    tanggal_diterima: '2026-07-06',
    nomor_surat: '005/42/Ds-Lkj/VII/2026',
    tanggal_surat: '2026-07-05',
    asal_surat: 'Pemerintah Desa Lengkongjaya',
    perihal: 'Undangan Rapat Koordinasi',
    keterangan: 'Hadir lengkap',
    status_tinjauan: 'selesai',
    lampiran_path: null,
    lampiran_nama: null,
    lampiran_tipe: null,
    dibuat_oleh: 'Sekretaris 1',
    ditinjau_oleh: 'Sekretaris 2',
    created_at: '2026-07-06T08:00:00Z',
    updated_at: '2026-07-06T08:00:00Z',
  },
  {
    id: 'm2',
    tanggal_diterima: '2026-07-08',
    nomor_surat: '099/DRAFT/VII/2026',
    tanggal_surat: '2026-07-08',
    asal_surat: 'Pihak Eksternal',
    perihal: 'Draft Belum Final',
    keterangan: '',
    status_tinjauan: 'draft',
    lampiran_path: null,
    lampiran_nama: null,
    lampiran_tipe: null,
    dibuat_oleh: 'Sekretaris 1',
    ditinjau_oleh: null,
    created_at: '2026-07-08T08:00:00Z',
    updated_at: '2026-07-08T08:00:00Z',
  },
]

const SAMPLE_KELUAR: SuratKeluar[] = [
  {
    id: 'k1',
    nomor_urut: 1,
    tanggal_surat: '2026-07-07',
    nomor_surat: '001/KKN26-UNSIL/VII/2026',
    tujuan_surat: 'Kepala Desa Lengkongjaya',
    perihal: 'Permohonan Izin Kegiatan KKN',
    penanggung_jawab: 'Koordinator Desa',
    keterangan: 'Terkirim',
    status_tinjauan: 'selesai',
    lampiran_path: null,
    lampiran_nama: null,
    lampiran_tipe: null,
    dibuat_oleh: 'Sekretaris 1',
    ditinjau_oleh: 'Sekretaris 2',
    created_at: '2026-07-07T08:00:00Z',
    updated_at: '2026-07-07T08:00:00Z',
  },
]

const BASE_OPTIONS: ExportOptions = {
  cakupan: 'keduanya',
  tanggalMulai: '',
  tanggalSelesai: '',
  sertakanDraft: false,
  modeTandaTangan: 'kosong',
  namaTandaTanganCustom: '',
  barisKosongTambahan: 0,
}

describe('Generator Export Buku Agenda KKN Universitas Siliwangi', () => {
  it('menghasilkan Workbook Excel 2 Sheet sesuai kop dan 7 kolom resmi terlampir', async () => {
    const wb = createAgendaWorkbook(
      SAMPLE_MASUK,
      SAMPLE_KELUAR,
      DEFAULT_PENGATURAN_KKN,
      BASE_OPTIONS,
    )

    expect(wb.worksheets.map((ws) => ws.name)).toEqual([
      'Agenda Surat Masuk',
      'Agenda Surat Keluar',
    ])

    // Cek Sheet 1: Buku Agenda Surat Masuk
    const wsMasuk = wb.getWorksheet('Agenda Surat Masuk')!
    expect(wsMasuk.pageSetup.orientation).toBe('landscape')
    expect(wsMasuk.getCell('A1').value).toBe('BUKU AGENDA SURAT MASUK')
    expect(wsMasuk.getCell('A2').value).toBe('KULIAH KERJA NYATA (KKN) TAHUN 2026')
    expect(wsMasuk.getCell('C4').value).toBe(': 26')
    expect(wsMasuk.getCell('C5').value).toBe(': Lengkongjaya')
    expect(wsMasuk.getCell('F5').value).toBe(': Cigalontang')
    expect(wsMasuk.getCell('C6').value).toBe(': Universitas Siliwangi')

    const headerMasuk = [1, 2, 3, 4, 5, 6, 7].map((c) => wsMasuk.getRow(8).getCell(c).value)
    expect(headerMasuk).toEqual([
      'No',
      'Tanggal Diterima',
      'Nomor Surat',
      'Tanggal Surat',
      'Asal Surat',
      'Perihal',
      'Keterangan',
    ])

    // Draft tidak ikut saat sertakanDraft = false -> hanya 1 baris data (baris 9)
    expect(wsMasuk.getRow(9).getCell(1).value).toBe('1.')
    expect(wsMasuk.getRow(9).getCell(3).value).toBe('005/42/Ds-Lkj/VII/2026')
    // Petugas Pencatat di baris 11 & tanda tangan di baris 15
    expect(wsMasuk.getCell('F11').value).toBe('Petugas Pencatat,')
    expect(wsMasuk.getCell('F15').value).toBe('(................................)')

    // Cek Sheet 2: Buku Agenda Surat Keluar
    const wsKeluar = wb.getWorksheet('Agenda Surat Keluar')!
    expect(wsKeluar.getCell('A1').value).toBe('BUKU AGENDA SURAT KELUAR')
    const headerKeluar = [1, 2, 3, 4, 5, 6, 7].map((c) => wsKeluar.getRow(8).getCell(c).value)
    expect(headerKeluar).toEqual([
      'No.',
      'Tanggal Surat',
      'Nomor Surat',
      'Tujuan Surat',
      'Perihal',
      'Penanggung Jawab',
      'Keterangan',
    ])
    expect(wsKeluar.getRow(9).getCell(1).value).toBe('1.')
    expect(wsKeluar.getRow(9).getCell(6).value).toBe('Koordinator Desa')

    // Pastikan dapat ditulis ke buffer .xlsx valid
    const buffer = await wb.xlsx.writeBuffer()
    expect(buffer.byteLength).toBeGreaterThan(2000)
  })

  it('menghasilkan PDF A4 Landscape 2 halaman saat cakupan keduanya dipilih', () => {
    const doc = createAgendaPdf(
      SAMPLE_MASUK,
      SAMPLE_KELUAR,
      DEFAULT_PENGATURAN_KKN,
      BASE_OPTIONS,
    )
    expect(doc.getNumberOfPages()).toBe(2)
    expect(doc.internal.pageSize.getWidth()).toBeGreaterThan(doc.internal.pageSize.getHeight())
  })
})
