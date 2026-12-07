import { describe, expect, it } from 'vitest'
import {
  buildMultiTujuanEntries,
  generateNomorSurat,
  getNextNomorUrut,
  isDuplicateNomorSurat,
  parseMultiTujuan,
  toRomanMonth,
} from '../numbering'

describe('Utilitas Penomoran Surat Keluar KKN', () => {
  it('mengonversi bulan 1-12 menjadi angka Romawi dengan benar', () => {
    expect(toRomanMonth(1)).toBe('I')
    expect(toRomanMonth(7)).toBe('VII')
    expect(toRomanMonth(12)).toBe('XII')
  })

  it('menghasilkan format nomor surat KKN Unsil default dan kustom', () => {
    expect(
      generateNomorSurat({
        nomorUrut: 1,
        tanggalSurat: '2026-07-15',
        template: '{NO}/KKN26-UNSIL/{BULAN_ROMAWI}/{TAHUN}',
      }),
    ).toBe('001/KKN26-UNSIL/VII/2026')

    expect(
      generateNomorSurat({
        nomorUrut: 12,
        tanggalSurat: '2026-08-03',
        template: '{NO}/{KODE}/KKN26/{BULAN_ROMAWI}/{TAHUN}',
        kode: 'und',
      }),
    ).toBe('012/UND/KKN26/VIII/2026')

    // Rapikan double slash bila {KODE} dikosongkan
    expect(
      generateNomorSurat({
        nomorUrut: 3,
        tanggalSurat: '2026-08-03',
        template: '{NO}/{KODE}/KKN26/{BULAN_ROMAWI}/{TAHUN}',
        kode: '',
      }),
    ).toBe('003/KKN26/VIII/2026')
  })

  it('menghitung nomor urut berikutnya dari nomor_urut maupun awalan nomor_surat', () => {
    const existing = [
      { nomor_urut: 1, nomor_surat: '001/KKN26-UNSIL/VII/2026' },
      { nomor_urut: null, nomor_surat: '004/KKN26-UNSIL/VII/2026' },
    ]
    expect(getNextNomorUrut(existing)).toBe(5)
    expect(getNextNomorUrut([])).toBe(1)
  })

  it('mendeteksi duplikasi nomor surat keluar secara case-insensitive', () => {
    const existing = [
      { id: 'a1', nomor_surat: '001/KKN26-UNSIL/VII/2026' },
      { id: 'a2', nomor_surat: '002/KKN26-UNSIL/VII/2026' },
    ]
    expect(isDuplicateNomorSurat(' 001/kkn26-unsil/vii/2026 ', existing)).toBe(true)
    expect(isDuplicateNomorSurat('001/KKN26-UNSIL/VII/2026', existing, 'a1')).toBe(false)
    expect(isDuplicateNomorSurat('003/KKN26-UNSIL/VII/2026', existing)).toBe(false)
  })

  it('memecah daftar banyak tujuan (undangan) dan menghasilkan entri berurutan maupun nomor sama', () => {
    const raw = `1. Kepala Desa Lengkongjaya\n- Ketua BPD Lengkongjaya\n\n* Babinsa Desa Lengkongjaya`
    const parsed = parseMultiTujuan(raw)
    expect(parsed).toEqual([
      'Kepala Desa Lengkongjaya',
      'Ketua BPD Lengkongjaya',
      'Babinsa Desa Lengkongjaya',
    ])

    const berurutan = buildMultiTujuanEntries({
      tujuanList: parsed,
      modeNomor: 'berurutan',
      startingNomorUrut: 5,
      nomorSuratJikaSama: '',
      template: '{NO}/KKN26-UNSIL/{BULAN_ROMAWI}/{TAHUN}',
      tanggal_surat: '2026-07-20',
      perihal: 'Undangan Lokakarya Desa',
      penanggung_jawab: 'Divisi Acara',
      keterangan: 'Undangan pembukaan',
      status_tinjauan: 'perlu_tinjauan',
      dibuat_oleh: 'Sekretaris 1',
    })

    expect(berurutan).toHaveLength(3)
    expect(berurutan.map((e) => e.nomor_surat)).toEqual([
      '005/KKN26-UNSIL/VII/2026',
      '006/KKN26-UNSIL/VII/2026',
      '007/KKN26-UNSIL/VII/2026',
    ])

    const sama = buildMultiTujuanEntries({
      tujuanList: parsed,
      modeNomor: 'sama',
      startingNomorUrut: 5,
      nomorSuratJikaSama: '005/KKN26-UNSIL/VII/2026',
      template: '{NO}/KKN26-UNSIL/{BULAN_ROMAWI}/{TAHUN}',
      tanggal_surat: '2026-07-20',
      perihal: 'Undangan Lokakarya Desa',
      penanggung_jawab: 'Divisi Acara',
      keterangan: '',
      status_tinjauan: 'selesai',
      dibuat_oleh: 'Sekretaris 2',
    })

    expect(sama.every((e) => e.nomor_surat === '005/KKN26-UNSIL/VII/2026')).toBe(true)
  })
})
