import ExcelJS from 'exceljs';

const escapeCsvCell = (value) => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  let str = String(value ?? '').replace(/\r\n|\r|\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
};

const formatTextForExcelCsv = (value) => {
  const clean = String(value ?? '').replace(/\r\n|\r|\n/g, ' ').trim();
  if (!clean) return '""';
  if (clean.length > 255) {
    return escapeCsvCell(clean);
  }
  const safeInner = clean.replace(/"/g, '""');
  return `"=""${safeInner}"""`;
};

export const sendTabularExport = async (
  req,
  res,
  {
    baseFilename = 'export',
    sheetName = 'Export',
    headers,
    rows,
    textCols = [] // 0-based column indexes locked as Text (e.g. Roll Number)
  }
) => {
  const cleanBase = String(baseFilename)
    .replace(/\.(csv|xlsx)$/i, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_');

  const format = String(req.query?.format || 'csv').toLowerCase();
  const textColSet = new Set(textCols);

  if (format === 'xlsx') {
    const workbook = new ExcelJS.Workbook();
    const safeSheetName =
      String(sheetName)
        .replace(/[\\/?*[\]:]/g, ' ')
        .trim()
        .slice(0, 31) || 'Export';

    const sheet = workbook.addWorksheet(safeSheetName);
    sheet.views = [{ state: 'frozen', ySplit: 1 }];

    const headerRow = sheet.addRow(headers);
    headerRow.font = { bold: true };

    for (const row of rows) {
      const normalizedRow = headers.map((_, colIdx) => {
        const val = row[colIdx];
        if (textColSet.has(colIdx)) {
          return val == null ? '' : String(val).replace(/\r\n|\r|\n/g, ' ').trim();
        }
        if (typeof val === 'number' && Number.isFinite(val)) {
          return val;
        }
        return val ?? '';
      });

      const addedRow = sheet.addRow(normalizedRow);
      for (const colIdx of textColSet) {
        addedRow.getCell(colIdx + 1).numFmt = '@';
      }
    }

    headers.forEach((header, colIdx) => {
      const col = sheet.getColumn(colIdx + 1);
      if (textColSet.has(colIdx)) {
        col.numFmt = '@';
      }
      let maxLen = String(header ?? '').length;
      for (const row of rows) {
        const len = String(row[colIdx] ?? '').length;
        if (len > maxLen) maxLen = len;
      }
      col.width = Math.min(Math.max(maxLen + 3, 14), 45);
    });

    const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${cleanBase}.xlsx"`);
    res.setHeader('Content-Length', buffer.length);
    return res.status(200).send(buffer);
  }

  // Default: Excel-safe UTF-8 CSV (BOM + CRLF + ="..." text lock)
  const csvLines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    const line = headers
      .map((_, colIdx) =>
        textColSet.has(colIdx) ? formatTextForExcelCsv(row[colIdx]) : escapeCsvCell(row[colIdx])
      )
      .join(',');
    csvLines.push(line);
  }

  const csv = csvLines.join('\r\n') + '\r\n';
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${cleanBase}.csv"`);
  return res.status(200).send('\uFEFF' + csv);
};
