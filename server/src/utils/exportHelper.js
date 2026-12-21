import ExcelJS from 'exceljs';

const ISO_TIMESTAMP_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

const istFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: true
});

const normalizeHeaderName = (header) => {
  const str = String(header ?? '').trim();
  if (/^department(\s+name)?$/i.test(str)) {
    return 'Course';
  }
  return str;
};

const formatValueIfTimestamp = (value) => {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return `${istFormatter.format(value)} IST`;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (ISO_TIMESTAMP_REGEX.test(trimmed)) {
      const parsed = new Date(trimmed);
      if (!Number.isNaN(parsed.getTime())) {
        return `${istFormatter.format(parsed)} IST`;
      }
    }
  }
  return value;
};

const normalizeTextValue = (value, { stripLeadingAt = false } = {}) => {
  const formatted = formatValueIfTimestamp(value);
  let str = String(formatted ?? '').replace(/\r\n|\r|\n/g, ' ').trim();
  if (stripLeadingAt) {
    str = str.replace(/^@+/, '').trim();
  }
  return str;
};

const escapeCsvCell = (value) => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  let str = normalizeTextValue(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
};

const formatTextForExcelCsv = (value) => {
  const clean = normalizeTextValue(value, { stripLeadingAt: true });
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
  const normalizedHeaders = headers.map(normalizeHeaderName);

  if (format === 'xlsx') {
    const workbook = new ExcelJS.Workbook();
    const safeSheetName =
      String(sheetName)
        .replace(/[\\/?*[\]:]/g, ' ')
        .trim()
        .slice(0, 31) || 'Export';

    const sheet = workbook.addWorksheet(safeSheetName);
    sheet.views = [{ state: 'frozen', ySplit: 1 }];

    const headerRow = sheet.addRow(normalizedHeaders);
    headerRow.font = { bold: true };

    for (const row of rows) {
      const normalizedRow = normalizedHeaders.map((_, colIdx) => {
        if (textColSet.has(colIdx)) {
          return normalizeTextValue(row[colIdx], { stripLeadingAt: true });
        }
        const val = formatValueIfTimestamp(row[colIdx]);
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

    normalizedHeaders.forEach((header, colIdx) => {
      const col = sheet.getColumn(colIdx + 1);
      if (textColSet.has(colIdx)) {
        col.numFmt = '@';
      }
      let maxLen = String(header ?? '').length;
      for (const row of rows) {
        const cellVal = textColSet.has(colIdx)
          ? normalizeTextValue(row[colIdx], { stripLeadingAt: true })
          : formatValueIfTimestamp(row[colIdx]);
        const len = String(cellVal ?? '').length;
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
  const csvLines = [normalizedHeaders.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    const line = normalizedHeaders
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
