import { useState } from 'react';
import { Calendar, Clock, Users, AlertCircle, Loader2 } from 'lucide-react';
import type { AnswerValue, PublicEvent } from '../types';
import { formatDateTime, getEventStatus, validateFormSubmission } from '../lib/validation';
import { DynamicFormField } from './DynamicFormField';
import { MarkdownRenderer } from './MarkdownRenderer';
import { StatusBadge } from './StatusBadge';

interface RegistrationFormViewProps {
  event: PublicEvent;
  isPreview?: boolean;
  submitting?: boolean;
  serverError?: string | null;
  onSubmit?: (answers: Record<string, AnswerValue>) => Promise<void> | void;
}

export function RegistrationFormView({
  event,
  isPreview = false,
  submitting = false,
  serverError = null,
  onSubmit,
}: RegistrationFormViewProps) {
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [previewSubmitted, setPreviewSubmitted] = useState(false);

  const status = getEventStatus(event);
  const canSubmit = isPreview || status === 'Open';

  const handleFieldChange = (fieldId: string, value: AnswerValue) => {
    setAnswers((prev) => ({ ...prev, [fieldId]: value }));
    if (fieldErrors[fieldId]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[fieldId];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || submitting) return;

    const errors = validateFormSubmission(event.form_fields, answers);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    if (isPreview) {
      setPreviewSubmitted(true);
      return;
    }

    if (onSubmit) {
      await onSubmit(answers);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Top Google-Forms-style Event Header Card */}
      <div className="rounded-xl border border-[#1E3A5F] bg-[#0F2238] shadow-sm overflow-hidden">
        <div className="h-2 bg-gradient-to-r from-[#00629B] via-[#00B5E2] to-[#38BDF8]" />
        <div className="p-5 sm:p-7 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F1F5F9]">
              {event.title || 'Untitled Event'}
            </h1>
            <StatusBadge status={status} />
          </div>

          {event.description ? (
            <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              {event.description}
            </p>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#1E3A5F] text-xs sm:text-sm text-[#94A3B8]">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#38BDF8] shrink-0" />
              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]/70 font-medium">
                  Event Date
                </div>
                <div className="font-medium text-[#F1F5F9]">
                  {formatDateTime(event.event_date)}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#38BDF8] shrink-0" />
              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]/70 font-medium">
                  Deadline
                </div>
                <div className="font-medium text-[#F1F5F9]">
                  {formatDateTime(event.registration_deadline)}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#38BDF8] shrink-0" />
              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]/70 font-medium">
                  Seats Left
                </div>
                <div className="font-semibold text-[#38BDF8]">
                  {event.seats_remaining} / {event.max_seats}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Rules & Guidelines Card */}
      {event.rules_markdown?.trim() ? (
        <div className="rounded-xl border border-[#1E3A5F] bg-[#0F2238] p-5 sm:p-6 shadow-sm">
          <MarkdownRenderer content={event.rules_markdown} />
        </div>
      ) : null}

      {/* Closed / Full Banner */}
      {!isPreview && status !== 'Open' ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 sm:p-5 flex items-start gap-3 text-amber-200">
          <AlertCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold">
              {status === 'Full'
                ? 'All seats have been filled.'
                : 'Registrations are closed.'}
            </p>
            <p className="text-amber-200/80 mt-0.5">
              {status === 'Full'
                ? 'This event has reached its maximum seat capacity.'
                : 'The registration form is no longer accepting responses.'}
            </p>
          </div>
        </div>
      ) : null}

      {/* Preview Mode Notice */}
      {isPreview ? (
        <div className="rounded-xl border border-[#38BDF8]/40 bg-[#00629B]/20 px-4 py-3 text-xs sm:text-sm text-[#F1F5F9] flex items-center justify-between">
          <span>
            <strong className="text-[#38BDF8]">Preview Mode:</strong> This is how participants will see the form. Submissions are not saved.
          </span>
          {previewSubmitted ? (
            <span className="font-semibold text-emerald-400">Validation passed!</span>
          ) : null}
        </div>
      ) : null}

      {/* Server Error Alert */}
      {serverError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 flex items-start gap-3 text-red-200 text-sm"
        >
          <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Could not complete registration</p>
            <p className="mt-0.5 text-red-200/90">{serverError}</p>
          </div>
        </div>
      ) : null}

      {/* Dynamic Form Fields */}
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {event.form_fields.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#1E3A5F] bg-[#0F2238] p-8 text-center text-sm text-[#94A3B8]">
            No form fields configured yet.
          </div>
        ) : (
          event.form_fields.map((field) => (
            <DynamicFormField
              key={field.id}
              field={field}
              value={answers[field.id]}
              error={fieldErrors[field.id]}
              disabled={!canSubmit || submitting}
              onChange={handleFieldChange}
            />
          ))
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <button
            type="submit"
            disabled={!canSubmit || submitting || event.form_fields.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#00629B] hover:bg-[#0077BD] disabled:bg-[#1E3A5F] disabled:text-[#94A3B8]/60 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 min-h-[46px] text-sm sm:text-base shadow-sm transition-colors focus-brand cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : isPreview ? (
              'Test Validation (Preview)'
            ) : (
              'Submit Registration'
            )}
          </button>

          <span className="text-xs text-[#94A3B8]">
            <span className="text-red-400">*</span> Indicates required question
          </span>
        </div>
      </form>
    </div>
  );
}
