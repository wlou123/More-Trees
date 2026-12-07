const exportColumns = [
  { header: 'Account ID', key: 'accountId' },
  { header: 'Full Name', key: 'fullName' },
  { header: 'Email', key: 'email' },
  { header: 'Role', key: 'role' },
  { header: 'Joined On', key: 'joinedOn' },
  { header: 'Registered Events', key: 'registeredEvents' },
]

const formatFileDate = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const buildFileName = (extension, date = new Date()) => {
  return `volunteer-information-${formatFileDate(date)}.${extension}`
}

// Prevent spreadsheet applications from evaluating exported values as formulas.
const protectSpreadsheetValue = (value) => {
  const text = String(value ?? '')
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
}

const escapeCsvValue = (value) => {
  const protectedValue = protectSpreadsheetValue(value)
  return `"${protectedValue.replaceAll('"', '""')}"`
}

const downloadBlob = (blob, fileName) => {
  const downloadUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = downloadUrl
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(downloadUrl), 0)
}

export const exportVolunteerInformationCsv = (rows) => {
  const csvRows = [
    exportColumns.map((column) => escapeCsvValue(column.header)).join(','),
    ...rows.map((row) => exportColumns.map((column) => escapeCsvValue(row[column.key])).join(',')),
  ]
  const csvContent = `\uFEFF${csvRows.join('\r\n')}`
  const csvBlob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' })
  downloadBlob(csvBlob, buildFileName('csv'))
}

export const exportVolunteerInformationPdf = async (rows) => {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const document = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const generatedOn = new Date().toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  document.setProperties({ title: 'Volunteer Information' })
  document.setFontSize(16)
  document.setTextColor(21, 75, 55)
  document.text('Volunteer Information', 10, 14)
  document.setFontSize(9)
  document.setTextColor(90, 90, 90)
  document.text(
    `Generated on ${generatedOn} | ${rows.length} volunteer${rows.length === 1 ? '' : 's'}`,
    10,
    21,
  )

  autoTable(document, {
    startY: 27,
    head: [exportColumns.map((column) => column.header)],
    body: rows.map((row) => exportColumns.map((column) => String(row[column.key] ?? ''))),
    theme: 'grid',
    margin: { left: 10, right: 10, bottom: 12 },
    styles: {
      cellPadding: 2,
      fontSize: 7.5,
      overflow: 'linebreak',
      valign: 'top',
    },
    headStyles: {
      fillColor: [31, 111, 78],
      textColor: 255,
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 46 },
      1: { cellWidth: 34 },
      2: { cellWidth: 48 },
      3: { cellWidth: 19 },
      4: { cellWidth: 26 },
      5: { cellWidth: 104 },
    },
  })

  const pageCount = document.getNumberOfPages()
  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    document.setPage(pageNumber)
    document.setFontSize(8)
    document.setTextColor(100, 100, 100)
    document.text(
      `Page ${pageNumber} of ${pageCount}`,
      document.internal.pageSize.getWidth() - 10,
      document.internal.pageSize.getHeight() - 5,
      { align: 'right' },
    )
  }

  document.save(buildFileName('pdf'))
}
