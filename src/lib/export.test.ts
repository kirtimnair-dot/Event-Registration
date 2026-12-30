import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { buildCsvString, buildExportRows, buildXlsxBuffer } from './export';
import type { EventRecord, RegistrationRecord } from '../types';

const mockEvent: Pick<EventRecord, 'form_fields'> = {
  form_fields: [
    { id: 'field_full_name', label: 'Full Name', type: 'text', required: true },
    { id: 'field_topics', label: 'Topics', type: 'checkbox', required: false },
  ],
};

const mockRegistrations: RegistrationRecord[] = [
  {
    id: 'reg-1',
    event_id: 'ev-1',
    email: 'student@example.com',
    roll_no: '2024PE0001',
    answers: {
      field_full_name: 'Riya, Patel',
      field_topics: ['DSA', 'AI'],
    },
    created_at: '2026-01-10T10:00:00.000Z',
  },
];

describe('export helpers', () => {
  it('flattens dynamic answers using field labels', () => {
    const rows = buildExportRows(mockEvent, mockRegistrations);
    expect(rows).toHaveLength(1);
    expect(rows[0]['Full Name']).toBe('Riya, Patel');
    expect(rows[0]['Topics']).toBe('DSA, AI');
    expect(rows[0].Email).toBe('student@example.com');
    expect(rows[0]['Roll No / PRN']).toBe('2024PE0001');
  });

  it('escapes commas and quotes in CSV output', () => {
    const csv = buildCsvString(mockEvent, mockRegistrations);
    expect(csv).toContain('"Riya, Patel"');
    expect(csv).toContain('"DSA, AI"');
  });

  it('generates a valid ExcelJS workbook with frozen bold headers', async () => {
    const buffer = await buildXlsxBuffer(mockEvent, mockRegistrations);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);

    const sheet = workbook.getWorksheet('Registrations');
    expect(sheet).toBeDefined();
    expect(sheet!.views?.[0]).toMatchObject({ state: 'frozen', ySplit: 1 });
    expect(sheet!.getRow(1).font?.bold).toBe(true);
    expect(sheet!.getRow(1).values).toContain('Full Name');
    expect(sheet!.getRow(2).values).toContain('Riya, Patel');
    expect(sheet!.getRow(2).values).toContain('DSA, AI');
  });
});
