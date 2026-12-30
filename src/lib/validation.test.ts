import { describe, expect, it } from 'vitest';
import {
  extractIdentityFields,
  getEventStatus,
  mapRpcErrorMessage,
  slugify,
  validateFormSubmission,
} from './validation';
import type { FormField } from '../types';

const sampleFields: FormField[] = [
  { id: 'field_full_name', label: 'Full Name', type: 'text', required: true },
  { id: 'field_email', label: 'Email Address', type: 'email', required: true },
  { id: 'field_roll_no', label: 'Roll No / PRN', type: 'text', required: true },
  { id: 'field_phone', label: 'Phone', type: 'tel', required: false },
  {
    id: 'field_branch',
    label: 'Branch',
    type: 'select',
    required: true,
    options: ['Computer Engineering', 'Information Technology'],
  },
  {
    id: 'field_topics',
    label: 'Topics',
    type: 'checkbox',
    required: false,
    options: ['DSA', 'Web', 'AI'],
  },
];

describe('getEventStatus', () => {
  const future = new Date(Date.now() + 86400000).toISOString();
  const past = new Date(Date.now() - 86400000).toISOString();

  it('returns Open when is_open is true, deadline is in future, and seats > 0', () => {
    expect(
      getEventStatus({ is_open: true, registration_deadline: future, seats_remaining: 10 })
    ).toBe('Open');
  });

  it('returns Full when seats_remaining is 0', () => {
    expect(
      getEventStatus({ is_open: true, registration_deadline: future, seats_remaining: 0 })
    ).toBe('Full');
  });

  it('returns Closed when is_open is false', () => {
    expect(
      getEventStatus({ is_open: false, registration_deadline: future, seats_remaining: 10 })
    ).toBe('Closed');
  });

  it('returns Closed when deadline has passed', () => {
    expect(
      getEventStatus({ is_open: true, registration_deadline: past, seats_remaining: 10 })
    ).toBe('Closed');
  });
});

describe('validateFormSubmission', () => {
  it('flags missing required fields', () => {
    const errors = validateFormSubmission(sampleFields, {});
    expect(errors.field_full_name).toBeDefined();
    expect(errors.field_email).toBeDefined();
    expect(errors.field_roll_no).toBeDefined();
    expect(errors.field_branch).toBeDefined();
    expect(errors.field_phone).toBeUndefined();
  });

  it('validates email and phone formats', () => {
    const errors = validateFormSubmission(sampleFields, {
      field_full_name: 'Aarav',
      field_email: 'not-an-email',
      field_roll_no: '2024PE0123',
      field_phone: 'abc',
      field_branch: 'Computer Engineering',
    });
    expect(errors.field_email).toMatch(/valid email/i);
    expect(errors.field_phone).toMatch(/valid phone/i);
  });

  it('passes with valid answers', () => {
    const errors = validateFormSubmission(sampleFields, {
      field_full_name: 'Aarav Sharma',
      field_email: 'aarav@student.mes.ac.in',
      field_roll_no: '2024PE0123',
      field_phone: '+91 9876543210',
      field_branch: 'Computer Engineering',
      field_topics: ['DSA', 'Web'],
    });
    expect(errors).toEqual({});
  });
});

describe('extractIdentityFields', () => {
  it('extracts email and roll_no from standard or custom field IDs', () => {
    const customFields: FormField[] = [
      { id: 'custom_1', label: 'Student Email', type: 'email', required: true },
      { id: 'custom_2', label: 'PRN / Roll Number', type: 'text', required: true },
    ];
    const result = extractIdentityFields(customFields, {
      custom_1: '  test@example.com ',
      custom_2: ' 2024PE9999 ',
    });
    expect(result).toEqual({
      email: 'test@example.com',
      rollNo: '2024PE9999',
    });
  });
});

describe('mapRpcErrorMessage', () => {
  it('maps database error codes to user-friendly messages', () => {
    expect(mapRpcErrorMessage('DUPLICATE_EMAIL: ...')).toMatch(/email address is already/i);
    expect(mapRpcErrorMessage('DUPLICATE_ROLL_NO: ...')).toMatch(/Roll No \/ PRN is already/i);
    expect(mapRpcErrorMessage('EVENT_FULL: ...')).toMatch(/all seats/i);
    expect(mapRpcErrorMessage('DEADLINE_PASSED: ...')).toMatch(/deadline/i);
    expect(mapRpcErrorMessage('REGISTRATION_CLOSED: ...')).toMatch(/closed/i);
  });
});

describe('slugify', () => {
  it('normalizes event titles to clean URL slugs', () => {
    expect(slugify('ZERO HOUR 2026!')).toBe('zero-hour-2026');
    expect(slugify('  AI & ML   Bootcamp  ')).toBe('ai-ml-bootcamp');
  });
});
