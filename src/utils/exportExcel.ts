import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'
import type { ExportOptions, PengaturanKKN, SuratKeluar, SuratMasuk } from '../types/surat'
import { formatTanggalIndonesia } from './dateFormat'
import {
  filterSuratKeluarForExport,
  filterSuratMasukForExport,
  resolveNamaPetugasTandaTangan,
} from './exportFilter'

const FONT_NAME = 'Times New Roman'

const THIN_BLACK_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FF000000' } },
  left: { style: 'thin', color: { argb: 'FF000000' } },
  bottom: { style: 'thin', color: { argb: 'FF000000' } },
  right: { style: 'thin', color: { argb: 'FF000000' } },
}

function setupSheetLayout(sheet: ExcelJS.Worksheet, columnWidths: number[]) {
  sheet.pageSetup = {
    paperSize: 9, // A4
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    margins: {
      left: 0.5,
      right: 0.5,
      top: 0.6,
      bottom: 0.6,
      header: 0.3,
      footer: 0.3,
    },
  }
  sheet.views = [{ showGridLines: true }]
  sheet.columns = columnWidths.map((width) => ({ width }))
}

function writeAgendaHeader(
  sheet: ExcelJS.Worksheet,
  judul: string,
  pengaturan: PengaturanKKN,
) {
  // Baris 1: Judul Utama
  sheet.mergeCells('A1:G1')
  const titleCell = sheet.getCell('A1')
  titleCell.value = judul
  titleCell.font = { name: FONT_NAME, size: 14, bold: true }
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' }
  sheet.getRow(1).height = 24

  // Baris 2: Subjudul KKN
  sheet.mergeCells('A2:G2')
  const subTitleCell = sheet.getCell('A2')
  subTitleCell.value = `KULIAH KERJA NYATA (KKN) TAHUN ${pengaturan.tahun_kkn}`
  subTitleCell.font = { name: FONT_NAME, size: 12, bold: true }
  subTitleCell.alignment = { horizontal: 'center', vertical: 'middle' }
  sheet.getRow(2).height = 20

  // Baris 3: Spasi
  sheet.getRow(3).height = 8

  // Baris 4: Kelompok
  sheet.mergeCells('A4:B4')
  sheet.getCell('A4').value = 'Kelompok'
  sheet.getCell('A4').font = { name: FONT_NAME, size: 11 }
  sheet.mergeCells('C4:G4')
  sheet.getCell('C4').value = `: ${pengaturan.kelompok}`
  sheet.getCell('C4').font = { name: FONT_NAME, size: 11 }
  sheet.getRow(4).height = 18

  // Baris 5: Desa & Kecamatan (sebaris sesuai format resmi terlampir)
  sheet.mergeCells('A5:B5')
  sheet.getCell('A5').value = 'Desa'
  sheet.getCell('A5').font = { name: FONT_NAME, size: 11 }
  sheet.mergeCells('C5:D5')
  sheet.getCell('C5').value = `: ${pengaturan.desa}`
  sheet.getCell('C5').font = { name: FONT_NAME, size: 11 }
  sheet.getCell('E5').value = 'Kecamatan'
  sheet.getCell('E5').font = { name: FONT_NAME, size: 11 }
  sheet.mergeCells('F5:G5')
  sheet.getCell('F5').value = `: ${pengaturan.kecamatan}`
  sheet.getCell('F5').font = { name: FONT_NAME, size: 11 }
  sheet.getRow(5).height = 18

  // Baris 6: Perguruan Tinggi
  sheet.mergeCells('A6:B6')
  sheet.getCell('A6').value = 'Perguruan Tinggi'
  sheet.getCell('A6').font = { name: FONT_NAME, size: 11 }
  sheet.mergeCells('C6:G6')
  sheet.getCell('C6').value = `: ${pengaturan.perguruan_tinggi}`
  sheet.getCell('C6').font = { name: FONT_NAME, size: 11 }
  sheet.getRow(6).height = 18

  // Baris 7: Spasi sebelum tabel
  sheet.getRow(7).height = 10
}

function writeTableAndSignature(
  sheet: ExcelJS.Worksheet,
  headers: string[],
  rows: string[][],
  namaPetugasLabel: string,
  barisKosongTambahan: number,
) {
  const headerRowIdx = 8
  const headerRow = sheet.getRow(headerRowIdx)
  headerRow.height = 28

  headers.forEach((headerText, idx) => {
    const cell = headerRow.getCell(idx + 1)
    cell.value = headerText
    cell.font = { name: FONT_NAME, size: 11, bold: true }
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
    cell.border = THIN_BLACK_BORDER
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF2F4F7' },
    }
  })

  const extraBlankRows = rows.length === 0 ? Math.max(4, barisKosongTambahan) : Math.max(0, barisKosongTambahan)
  const allRows: string[][] = [...rows]
  for (let i = 0; i < extraBlankRows; i++) {
    allRows.push([`${rows.length + i + 1}.`, '', '', '', '', '', ''])
  }

  let currentRowIdx = headerRowIdx + 1
  for (const rowValues of allRows) {
    const row = sheet.getRow(currentRowIdx)
    row.height = 24
    rowValues.forEach((val, colIdx) => {
      const cell = row.getCell(colIdx + 1)
      cell.value = val
      cell.font = { name: FONT_NAME, size: 11 }
      cell.border = THIN_BLACK_BORDER
      cell.alignment = {
        horizontal: colIdx === 0 ? 'center' : 'left',
        vertical: 'top',
        wrapText: true,
      }
    })
    currentRowIdx++
  }

  // Spasi sebelum tanda tangan Petugas Pencatat
  const signLabelRow = currentRowIdx + 1
  sheet.mergeCells(`F${signLabelRow}:G${signLabelRow}`)
  const petugasCell = sheet.getCell(`F${signLabelRow}`)
  petugasCell.value = 'Petugas Pencatat,'
  petugasCell.font = { name: FONT_NAME, size: 11 }
  petugasCell.alignment = { horizontal: 'center', vertical: 'middle' }
  sheet.getRow(signLabelRow).height = 20

  // Ruang kosong tanda tangan (3 baris)
  sheet.getRow(signLabelRow + 1).height = 18
  sheet.getRow(signLabelRow + 2).height = 18
  sheet.getRow(signLabelRow + 3).height = 18

  const signNameRow = signLabelRow + 4
  sheet.mergeCells(`F${signNameRow}:G${signNameRow}`)
  const signNameCell = sheet.getCell(`F${signNameRow}`)
  signNameCell.value = namaPetugasLabel
  signNameCell.font = { name: FONT_NAME, size: 11 }
  signNameCell.alignment = { horizontal: 'center', vertical: 'middle' }
  sheet.getRow(signNameRow).height = 20
}

export function createAgendaWorkbook(
  suratMasuk: SuratMasuk[],
  suratKeluar: SuratKeluar[],
  pengaturan: PengaturanKKN,
  options: ExportOptions,
): ExcelJS.Workbook {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = `Sekretaris KKN Kelompok ${pengaturan.kelompok} ${pengaturan.perguruan_tinggi}`
  workbook.created = new Date()

  const namaPetugasLabel = resolveNamaPetugasTandaTangan(options, pengaturan)

  if (options.cakupan === 'masuk' || options.cakupan === 'keduanya') {
    const filteredMasuk = filterSuratMasukForExport(suratMasuk, options)
    const sheetMasuk = workbook.addWorksheet('Agenda Surat Masuk')
    setupSheetLayout(sheetMasuk, [7, 19, 28, 19, 26, 36, 22])
    writeAgendaHeader(sheetMasuk, 'BUKU AGENDA SURAT MASUK', pengaturan)

    const masukRows = filteredMasuk.map((item, idx) => [
      `${idx + 1}.`,
      formatTanggalIndonesia(item.tanggal_diterima),
      item.nomor_surat,
      formatTanggalIndonesia(item.tanggal_surat),
      item.asal_surat,
      item.perihal,
      item.keterangan || '',
    ])

    writeTableAndSignature(
      sheetMasuk,
      ['No', 'Tanggal Diterima', 'Nomor Surat', 'Tanggal Surat', 'Asal Surat', 'Perihal', 'Keterangan'],
      masukRows,
      namaPetugasLabel,
      options.barisKosongTambahan,
    )
  }

  if (options.cakupan === 'keluar' || options.cakupan === 'keduanya') {
    const filteredKeluar = filterSuratKeluarForExport(suratKeluar, options)
    const sheetKeluar = workbook.addWorksheet('Agenda Surat Keluar')
    setupSheetLayout(sheetKeluar, [7, 19, 28, 26, 36, 22, 20])
    writeAgendaHeader(sheetKeluar, 'BUKU AGENDA SURAT KELUAR', pengaturan)

    const keluarRows = filteredKeluar.map((item, idx) => [
      `${idx + 1}.`,
      formatTanggalIndonesia(item.tanggal_surat),
      item.nomor_surat,
      item.tujuan_surat,
      item.perihal,
      item.penanggung_jawab || '',
      item.keterangan || '',
    ])

    writeTableAndSignature(
      sheetKeluar,
      ['No.', 'Tanggal Surat', 'Nomor Surat', 'Tujuan Surat', 'Perihal', 'Penanggung Jawab', 'Keterangan'],
      keluarRows,
      namaPetugasLabel,
      options.barisKosongTambahan,
    )
  }

  return workbook
}

export async function exportAgendaToExcel(
  suratMasuk: SuratMasuk[],
  suratKeluar: SuratKeluar[],
  pengaturan: PengaturanKKN,
  options: ExportOptions,
): Promise<void> {
  const workbook = createAgendaWorkbook(suratMasuk, suratKeluar, pengaturan, options)
  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })

  const suffix =
    options.cakupan === 'masuk'
      ? 'Surat_Masuk'
      : options.cakupan === 'keluar'
        ? 'Surat_Keluar'
        : 'Surat_Masuk_Keluar'
  const fileName = `Buku_Agenda_${suffix}_KKN_${pengaturan.kelompok}_${pengaturan.desa}_${pengaturan.tahun_kkn}.xlsx`
  saveAs(blob, fileName)
}
