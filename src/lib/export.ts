import ExcelJS from 'exceljs';
import type { AnswerValue, EventRecord, RegistrationRecord } from '../types';

export function formatAnswerValue(value: AnswerValue | undefined): string {
  if (value === undefined || value === null) return '';
  if (Array.isArray(value)) return value.join(', ');
  return String(value);
}

export function buildExportRows(
  event: Pick<EventRecord, 'form_fields'>,
  registrations: RegistrationRecord[]
): Record<string, string>[] {
  return registrations.map((reg, index) => {
    const row: Record<string, string> = {
      '#': String(index + 1),
      'Registration ID': reg.id,
      'Submitted At': new Date(reg.created_at).toLocaleString('en-IN'),
      Email: reg.email,
      'Roll No / PRN': reg.roll_no,
    };

    for (const field of event.form_fields) {
      const header =
        field.label in row ? `${field.label} (${field.id})` : field.label;
      row[header] = formatAnswerValue(reg.answers?.[field.id]);
    }

    return row;
  });
}

function getColumnHeaders(
  event: Pick<EventRecord, 'form_fields'>,
  rows: Record<string, string>[]
): string[] {
  if (rows.length > 0) {
    return Object.keys(rows[0]);
  }
  const baseHeaders = ['#', 'Registration ID', 'Submitted At', 'Email', 'Roll No / PRN'];
  const seen = new Set(baseHeaders);
  for (const field of event.form_fields) {
    const header = seen.has(field.label) ? `${field.label} (${field.id})` : field.label;
    seen.add(header);
    baseHeaders.push(header);
  }
  return baseHeaders;
}

export async function buildXlsxBuffer(
  event: Pick<EventRecord, 'form_fields'>,
  registrations: RegistrationRecord[]
): Promise<ArrayBuffer> {
  const rows = buildExportRows(event, registrations);
  const headers = getColumnHeaders(event, rows);

  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Registrations', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  worksheet.columns = headers.map((header) => {
    const maxCellLength = rows.reduce((max, row) => {
      const len = (row[header] ?? '').length;
      return len > max ? len : max;
    }, header.length);

    return {
      header,
      key: header,
      width: Math.min(48, Math.max(12, maxCellLength + 3)),
    };
  });

  for (const row of rows) {
    worksheet.addRow(row);
  }

  const headerRow = worksheet.getRow(1);
  headerRow.font = { bold: true };
  headerRow.commit();

  const buffer = await workbook.xlsx.writeBuffer();
  return buffer as ArrayBuffer;
}

export async function exportRegistrationsToXlsx(
  event: Pick<EventRecord, 'slug' | 'title' | 'form_fields'>,
  registrations: RegistrationRecord[]
): Promise<void> {
  const buffer = await buildXlsxBuffer(event, registrations);
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${event.slug || 'event'}-registrations.xlsx`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvString(
  event: Pick<EventRecord, 'form_fields'>,
  registrations: RegistrationRecord[]
): string {
  const rows = buildExportRows(event, registrations);
  const headers = getColumnHeaders(event, rows);

  if (rows.length === 0) {
    return headers.map(escapeCsvCell).join(',');
  }

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => headers.map((h) => escapeCsvCell(row[h] ?? '')).join(',')),
  ];
  return lines.join('\r\n');
}

export function exportRegistrationsToCsv(
  event: Pick<EventRecord, 'slug' | 'form_fields'>,
  registrations: RegistrationRecord[]
): void {
  const csv = buildCsvString(event, registrations);
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${event.slug || 'event'}-registrations.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
