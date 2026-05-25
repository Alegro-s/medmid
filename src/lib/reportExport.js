function escapeXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function buildWorkloadReport({ period, rows, averages }) {
  return {
    generatedAt: new Date().toISOString(),
    period,
    summary: averages,
    rows: rows.map((r) => ({
      doctorId: r.doctor_id,
      doctorName: r.doctor_name,
      date: r.work_date,
      patientsCount: r.patients_count,
      kpiPercent: r.kpi_percent,
      workMinutes: r.work_minutes,
      department: r.department,
      specialty: r.specialty,
    })),
  }
}

export function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function reportToXml(report) {
  const rows = report.rows
    .map(
      (r) =>
        `    <row>
      <doctorId>${escapeXml(r.doctorId ?? '')}</doctorId>
      <doctorName>${escapeXml(r.doctorName ?? '')}</doctorName>
      <date>${escapeXml(r.date ?? '')}</date>
      <patientsCount>${r.patientsCount ?? 0}</patientsCount>
      <kpiPercent>${r.kpiPercent ?? 0}</kpiPercent>
      <department>${escapeXml(r.department ?? '')}</department>
      <specialty>${escapeXml(r.specialty ?? '')}</specialty>
    </row>`
    )
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<workloadReport generatedAt="${escapeXml(report.generatedAt)}">
  <period from="${escapeXml(report.period?.from ?? '')}" to="${escapeXml(report.period?.to ?? '')}" />
  <summary>
    <avgKpi>${report.summary?.avgKpi ?? 0}</avgKpi>
    <avgPatients>${report.summary?.avgPatients ?? 0}</avgPatients>
    <departments>${report.summary?.departmentsCount ?? 0}</departments>
  </summary>
  <rows>
${rows}
  </rows>
</workloadReport>`
}

export function downloadXml(filename, xml) {
  const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export async function downloadWorkloadPdf(report, filename = 'workload_report.pdf') {
  const { jsPDF } = await import('jspdf')
  const autoTable = (await import('jspdf-autotable')).default
  const { applyCyrillicPdfFont, PDF_TABLE_FONT } = await import('./pdfCyrillicFont')

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  await applyCyrillicPdfFont(doc)

  const tableFont = { font: PDF_TABLE_FONT, fontStyle: 'normal' }

  doc.setFontSize(14)
  doc.text('Сводный отчёт по загрузке', 14, 12)
  doc.setFontSize(10)
  doc.text(`Период: ${report.period?.from ?? ''} — ${report.period?.to ?? ''}`, 14, 18)
  doc.text(
    `Средний KPI: ${(report.summary?.avgKpi ?? 0).toFixed(1)}% · среднее число пациентов: ${(report.summary?.avgPatients ?? 0).toFixed(1)} · отделений: ${report.summary?.departmentsCount ?? 0}`,
    14,
    24,
  )
  const body = (report.rows ?? []).map((r) => [
    r.doctorName ?? '—',
    r.date ?? '—',
    String(r.kpiPercent ?? 0),
    String(r.patientsCount ?? 0),
    String(r.department ?? '—'),
    String(r.specialty ?? '—'),
  ])
  autoTable(doc, {
    head: [['Врач', 'Дата', 'KPI %', 'Пациенты', 'Отделение', 'Специальность']],
    body,
    startY: 28,
    styles: { fontSize: 8, ...tableFont },
    headStyles: { fillColor: [66, 133, 244], textColor: 255, ...tableFont },
    bodyStyles: tableFont,
    alternateRowStyles: tableFont,
  })
  doc.save(filename)
}

export async function downloadWorkloadXlsx(report, filename = 'workload_report.xlsx') {
  const XLSX = await import('xlsx')
  const rows = (report.rows ?? []).map((r) => ({
    Врач: r.doctorName ?? '',
    Дата: r.date ?? '',
    'KPI %': r.kpiPercent ?? 0,
    Пациенты: r.patientsCount ?? 0,
    Отделение: r.department ?? '',
    Специальность: r.specialty ?? '',
  }))
  const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Врач: 'Нет данных' }])
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Загрузка')
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
