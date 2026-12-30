export type FormFieldType =
  | 'text'
  | 'email'
  | 'tel'
  | 'textarea'
  | 'select'
  | 'radio'
  | 'checkbox';

export interface FormField {
  /** Immutable identifier so renaming labels never breaks existing responses */
  id: string;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  helper_text?: string;
  required: boolean;
  options?: string[];
}

export interface EventRecord {
  id: string;
  slug: string;
  title: string;
  description: string;
  rules_markdown: string;
  event_date: string;
  registration_deadline: string;
  max_seats: number;
  is_open: boolean;
  form_fields: FormField[];
  confirmation_message: string;
  whatsapp_group_link: string | null;
  external_link: string | null;
  created_at: string;
}

export interface PublicEvent {
  id: string;
  slug: string;
  title: string;
  description: string;
  rules_markdown: string;
  event_date: string;
  registration_deadline: string;
  max_seats: number;
  is_open: boolean;
  form_fields: FormField[];
  created_at: string;
  registered_count: number;
  seats_remaining: number;
}

export type EventStatus = 'Open' | 'Full' | 'Closed';

export type AnswerValue = string | string[];

export interface RegistrationRecord {
  id: string;
  event_id: string;
  email: string;
  roll_no: string;
  answers: Record<string, AnswerValue>;
  created_at: string;
}

export interface SubmitRegistrationResult {
  registration_id: string;
  confirmation_message: string;
  whatsapp_group_link: string | null;
  external_link: string | null;
}
