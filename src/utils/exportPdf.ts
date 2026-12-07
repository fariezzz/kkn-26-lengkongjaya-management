import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { ExportOptions, PengaturanKKN, SuratKeluar, SuratMasuk } from '../types/surat'
import { formatTanggalIndonesia } from './dateFormat'
import {
  filterSuratKeluarForExport,
  filterSuratMasukForExport,
  resolveNamaPetugasTandaTangan,
} from './exportFilter'

interface JsPdfWithAutoTable extends jsPDF {
  lastAutoTable?: {
    finalY: number
  }
}

function drawAgendaHeader(
  doc: jsPDF,
  judul: string,
  pengaturan: PengaturanKKN,
): number {
  const pageWidth = doc.internal.pageSize.getWidth()
  const marginX = 14

  doc.setFont('times', 'bold')
  doc.setFontSize(13)
  doc.text(judul, pageWidth / 2, 16, { align: 'center' })

  doc.setFontSize(11.5)
  doc.text(`KULIAH KERJA NYATA (KKN) TAHUN ${pengaturan.tahun_kkn}`, pageWidth / 2, 22, {
    align: 'center',
  })

  doc.setFont('times', 'normal')
  doc.setFontSize(10.5)

  const labelX = marginX
  const colonX = marginX + 34
  const valX = marginX + 37

  const rightLabelX = 135
  const rightColonX = rightLabelX + 24
  const rightValX = rightLabelX + 27

  let y = 31
  doc.text('Kelompok', labelX, y)
  doc.text(':', colonX, y)
  doc.text(pengaturan.kelompok, valX, y)

  y += 5.5
  doc.text('Desa', labelX, y)
  doc.text(':', colonX, y)
  doc.text(pengaturan.desa, valX, y)

  doc.text('Kecamatan', rightLabelX, y)
  doc.text(':', rightColonX, y)
  doc.text(pengaturan.kecamatan, rightValX, y)

  y += 5.5
  doc.text('Perguruan Tinggi', labelX, y)
  doc.text(':', colonX, y)
  doc.text(pengaturan.perguruan_tinggi, valX, y)

  return y + 6
}

function drawSignatureBlock(doc: jsPDF, startY: number, namaPetugasLabel: string) {
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const signBlockHeight = 32

  let y = startY + 10
  if (y + signBlockHeight > pageHeight - 12) {
    doc.addPage()
    y = 24
  }

  const centerSignX = pageWidth - 48
  doc.setFont('times', 'normal')
  doc.setFontSize(10.5)
  doc.text('Petugas Pencatat,', centerSignX, y, { align: 'center' })
  doc.text(namaPetugasLabel, centerSignX, y + 22, { align: 'center' })
}

function appendBlankRows(rows: string[][], extraCount: number): string[][] {
  const blanks = rows.length === 0 ? Math.max(4, extraCount) : Math.max(0, extraCount)
  const combined = [...rows]
  for (let i = 0; i < blanks; i++) {
    combined.push([`${rows.length + i + 1}.`, '', '', '', '', '', ''])
  }
  return combined
}

export function createAgendaPdf(
  suratMasuk: SuratMasuk[],
  suratKeluar: SuratKeluar[],
  pengaturan: PengaturanKKN,
  options: ExportOptions,
): jsPDF {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  }) as JsPdfWithAutoTable

  const namaPetugasLabel = resolveNamaPetugasTandaTangan(options, pengaturan)
  let needsNewPage = false

  if (options.cakupan === 'masuk' || options.cakupan === 'keduanya') {
    const filteredMasuk = filterSuratMasukForExport(suratMasuk, options)
    const tableStartY = drawAgendaHeader(doc, 'BUKU AGENDA SURAT MASUK', pengaturan)

    const masukRows = appendBlankRows(
      filteredMasuk.map((item, idx) => [
        `${idx + 1}.`,
        formatTanggalIndonesia(item.tanggal_diterima),
        item.nomor_surat,
        formatTanggalIndonesia(item.tanggal_surat),
        item.asal_surat,
        item.perihal,
        item.keterangan || '',
      ]),
      options.barisKosongTambahan,
    )

    autoTable(doc, {
      startY: tableStartY,
      margin: { left: 14, right: 14, bottom: 14 },
      head: [
        ['No', 'Tanggal Diterima', 'Nomor Surat', 'Tanggal Surat', 'Asal Surat', 'Perihal', 'Keterangan'],
      ],
      body: masukRows,
      theme: 'grid',
      showHead: 'everyPage',
      styles: {
        font: 'times',
        fontSize: 10,
        textColor: [0, 0, 0],
        lineColor: [0, 0, 0],
        lineWidth: 0.25,
        cellPadding: 2.5,
        valign: 'top',
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: [242, 244, 247],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        halign: 'center',
        valign: 'middle',
      },
      columnStyles: {
        0: { cellWidth: 12, halign: 'center' },
        1: { cellWidth: 32 },
        2: { cellWidth: 46 },
        3: { cellWidth: 32 },
        4: { cellWidth: 44 },
        5: { cellWidth: 66 },
        6: { cellWidth: 37 },
      },
    })

    const finalY = doc.lastAutoTable?.finalY ?? tableStartY + 30
    drawSignatureBlock(doc, finalY, namaPetugasLabel)
    needsNewPage = true
  }

  if (options.cakupan === 'keluar' || options.cakupan === 'keduanya') {
    if (needsNewPage) {
      doc.addPage()
    }
    const filteredKeluar = filterSuratKeluarForExport(suratKeluar, options)
    const tableStartY = drawAgendaHeader(doc, 'BUKU AGENDA SURAT KELUAR', pengaturan)

    const keluarRows = appendBlankRows(
      filteredKeluar.map((item, idx) => [
        `${idx + 1}.`,
        formatTanggalIndonesia(item.tanggal_surat),
        item.nomor_surat,
        item.tujuan_surat,
        item.perihal,
        item.penanggung_jawab || '',
        item.keterangan || '',
      ]),
      options.barisKosongTambahan,
    )

    autoTable(doc, {
      startY: tableStartY,
      margin: { left: 14, right: 14, bottom: 14 },
      head: [
        ['No.', 'Tanggal Surat', 'Nomor Surat', 'Tujuan Surat', 'Perihal', 'Penanggung Jawab', 'Keterangan'],
      ],
      body: keluarRows,
      theme: 'grid',
      showHead: 'everyPage',
      styles: {
        font: 'times',
        fontSize: 10,
        textColor: [0, 0, 0],
        lineColor: [0, 0, 0],
        lineWidth: 0.25,
        cellPadding: 2.5,
        valign: 'top',
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: [242, 244, 247],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        halign: 'center',
        valign: 'middle',
      },
      columnStyles: {
        0: { cellWidth: 12, halign: 'center' },
        1: { cellWidth: 32 },
        2: { cellWidth: 48 },
        3: { cellWidth: 44 },
        4: { cellWidth: 64 },
        5: { cellWidth: 37 },
        6: { cellWidth: 32 },
      },
    })

    const finalY = doc.lastAutoTable?.finalY ?? tableStartY + 30
    drawSignatureBlock(doc, finalY, namaPetugasLabel)
  }

  return doc
}

export function exportAgendaToPdf(
  suratMasuk: SuratMasuk[],
  suratKeluar: SuratKeluar[],
  pengaturan: PengaturanKKN,
  options: ExportOptions,
): void {
  const doc = createAgendaPdf(suratMasuk, suratKeluar, pengaturan, options)
  const suffix =
    options.cakupan === 'masuk'
      ? 'Surat_Masuk'
      : options.cakupan === 'keluar'
        ? 'Surat_Keluar'
        : 'Surat_Masuk_Keluar'
  const fileName = `Buku_Agenda_${suffix}_KKN_${pengaturan.kelompok}_${pengaturan.desa}_${pengaturan.tahun_kkn}.pdf`
  doc.save(fileName)
}
