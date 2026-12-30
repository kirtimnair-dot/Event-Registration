import type { AnswerValue, EventStatus, FormField, PublicEvent } from '../types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d\s\-()]{7,20}$/;

export function getEventStatus(
  event: Pick<PublicEvent, 'is_open' | 'registration_deadline' | 'seats_remaining'>,
  now: Date = new Date()
): EventStatus {
  if (!event.is_open) return 'Closed';
  const deadline = new Date(event.registration_deadline);
  if (Number.isNaN(deadline.getTime()) || now.getTime() >= deadline.getTime()) {
    return 'Closed';
  }
  if (event.seats_remaining <= 0) return 'Full';
  return 'Open';
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function isEmptyAnswer(value: AnswerValue | undefined): boolean {
  if (value === undefined || value === null) return true;
  if (Array.isArray(value)) return value.length === 0;
  return value.trim().length === 0;
}

export function validateFormSubmission(
  fields: FormField[],
  answers: Record<string, AnswerValue>
): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const field of fields) {
    const rawValue = answers[field.id];
    const empty = isEmptyAnswer(rawValue);

    if (field.required && empty) {
      errors[field.id] = `${field.label} is required.`;
      continue;
    }

    if (empty) continue;

    if (typeof rawValue === 'string') {
      const trimmed = rawValue.trim();

      if (field.type === 'email' && !EMAIL_REGEX.test(trimmed)) {
        errors[field.id] = 'Please enter a valid email address.';
      } else if (field.type === 'tel' && !PHONE_REGEX.test(trimmed)) {
        errors[field.id] = 'Please enter a valid phone number.';
      } else if (
        (field.type === 'select' || field.type === 'radio') &&
        field.options &&
        field.options.length > 0 &&
        !field.options.includes(trimmed)
      ) {
        errors[field.id] = 'Please select a valid option.';
      }
    } else if (Array.isArray(rawValue) && field.type === 'checkbox') {
      if (field.options && field.options.length > 0) {
        const invalid = rawValue.some((item) => !field.options!.includes(item));
        if (invalid) {
          errors[field.id] = 'Invalid selection detected.';
        }
      }
    }
  }

  return errors;
}

/**
 * Resolves the canonical email and roll_no values required by `submit_registration`
 * from dynamic form fields, regardless of custom field IDs created in `/admin`.
 */
export function extractIdentityFields(
  fields: FormField[],
  answers: Record<string, AnswerValue>
): { email: string; rollNo: string } {
  const emailField =
    fields.find((f) => f.id === 'field_email') ||
    fields.find((f) => f.type === 'email') ||
    fields.find((f) => /email/i.test(f.label));

  const rollField =
    fields.find((f) => f.id === 'field_roll_no') ||
    fields.find((f) => /(roll\s*no|prn|roll\s*number|student\s*id)/i.test(f.label));

  const rawEmail = emailField ? answers[emailField.id] : undefined;
  const rawRoll = rollField ? answers[rollField.id] : undefined;

  return {
    email: typeof rawEmail === 'string' ? rawEmail.trim() : '',
    rollNo: typeof rawRoll === 'string' ? rawRoll.trim() : '',
  };
}

export function mapRpcErrorMessage(rawMessage: string): string {
  if (!rawMessage) return 'Something went wrong while submitting your registration.';

  if (rawMessage.includes('DUPLICATE_EMAIL')) {
    return 'This email address is already registered for this event.';
  }
  if (rawMessage.includes('DUPLICATE_ROLL_NO')) {
    return 'This Roll No / PRN is already registered for this event.';
  }
  if (rawMessage.includes('EVENT_FULL')) {
    return 'Sorry, all seats for this event have been filled.';
  }
  if (rawMessage.includes('DEADLINE_PASSED')) {
    return 'The registration deadline for this event has passed.';
  }
  if (rawMessage.includes('REGISTRATION_CLOSED')) {
    return 'Registrations are currently closed for this event.';
  }
  if (rawMessage.includes('EVENT_NOT_FOUND')) {
    return 'This event could not be found.';
  }
  if (rawMessage.includes('VALIDATION_ERROR')) {
    return rawMessage.replace(/^.*VALIDATION_ERROR:\s*/i, '');
  }

  return rawMessage;
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}
