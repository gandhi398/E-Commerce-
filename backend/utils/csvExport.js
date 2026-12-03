function escapeCSV(value) {
  if (value === null || value === undefined) return '';
  let str = String(value);

  // Neutralize CSV formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }

  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCSV(headers, rows) {
  const headerLine = headers.map((h) => escapeCSV(h.label)).join(',');
  const dataLines = rows.map((row) =>
    headers.map((h) => escapeCSV(row[h.key])).join(',')
  );
  return '\uFEFF' + [headerLine, ...dataLines].join('\r\n');
}

module.exports = { toCSV };