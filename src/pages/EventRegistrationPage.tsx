import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  MessageCircle,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { RegistrationFormView } from '../components/RegistrationFormView';
import { siteConfig } from '../config/site';
import { supabase } from '../lib/supabase';
import { extractIdentityFields, mapRpcErrorMessage } from '../lib/validation';
import type { AnswerValue, PublicEvent, SubmitRegistrationResult } from '../types';

export function EventRegistrationPage() {
  const { slug } = useParams<{ slug: string }>();
  const [event, setEvent] = useState<PublicEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<SubmitRegistrationResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<'id' | 'link' | null>(null);

  const fetchEvent = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);

    const { data, error } = await supabase
      .from('public_events')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();

    if (error || !data) {
      setNotFound(true);
      setEvent(null);
    } else {
      setEvent(data as PublicEvent);
      document.title = `${(data as PublicEvent).title} · ${siteConfig.titleSuffix}`;
    }
    setLoading(false);
  }, [slug]);

  useEffect(() => {
    fetchEvent();
  }, [fetchEvent]);

  const handleCopy = async (text: string, key: 'id' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Ignore clipboard failures on insecure origins
    }
  };

  const handleSubmit = async (answers: Record<string, AnswerValue>) => {
    if (!event) return;
    setSubmitting(true);
    setServerError(null);

    const { email, rollNo } = extractIdentityFields(event.form_fields, answers);

    if (!email) {
      setServerError('A valid Email field is required for registration.');
      setSubmitting(false);
      return;
    }
    if (!rollNo) {
      setServerError('A valid Roll No / PRN field is required for registration.');
      setSubmitting(false);
      return;
    }

    const { data, error } = await supabase.rpc('submit_registration', {
      p_slug: event.slug,
      p_email: email,
      p_roll_no: rollNo,
      p_answers: answers,
    });

    if (error) {
      const friendly = mapRpcErrorMessage(error.message);
      setServerError(friendly);
      setSubmitting(false);
      if (
        error.message.includes('EVENT_FULL') ||
        error.message.includes('REGISTRATION_CLOSED') ||
        error.message.includes('DEADLINE_PASSED')
      ) {
        fetchEvent();
      }
      return;
    }

    setConfirmation(data as SubmitRegistrationResult);
    setSubmitting(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <Layout maxWidthClass="max-w-3xl">
      <div className="mb-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#38BDF8] hover:text-[#00B5E2] transition-colors focus-brand rounded px-1 py-0.5"
        >
          <ArrowLeft className="h-4 w-4" />
          All Events
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-sm text-[#94A3B8] gap-2">
          <Loader2 className="h-5 w-5 animate-spin text-[#38BDF8]" />
          Loading event form...
        </div>
      ) : notFound || !event ? (
        <div className="rounded-xl border border-[#1E3A5F] bg-[#0F2238] p-8 text-center space-y-3 shadow-sm">
          <AlertCircle className="h-8 w-8 text-[#94A3B8] mx-auto" />
          <h1 className="text-xl font-bold text-[#F1F5F9]">Event Not Found</h1>
          <p className="text-sm text-[#94A3B8]">
            The registration link you followed may be invalid or removed.
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-lg bg-[#00629B] text-white px-4 py-2 text-sm font-semibold hover:bg-[#0077BD]"
          >
            Back to Open Registrations
          </Link>
        </div>
      ) : confirmation ? (
        <div className="max-w-2xl mx-auto rounded-xl border border-[#1E3A5F] bg-[#0F2238] shadow-sm overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-emerald-500 via-[#00B5E2] to-[#38BDF8]" />
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-3.5">
              <CheckCircle2 className="h-8 w-8 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h1 className="text-2xl font-bold text-[#F1F5F9]">
                  Registration Confirmed!
                </h1>
                <p className="text-sm text-[#94A3B8]">
                  You are registered for <strong className="text-[#F1F5F9]">{event.title}</strong>.
                </p>
              </div>
            </div>

            {/* Registration ID Box */}
            <div className="rounded-lg border border-[#1E3A5F] bg-[#0A192F] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]/70">
                  Unique Registration ID
                </div>
                <div className="font-mono text-sm font-semibold text-[#38BDF8] break-all">
                  {confirmation.registration_id}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(confirmation.registration_id, 'id')}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#1E3A5F] bg-[#0F2238] px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#38BDF8]/50 cursor-pointer shrink-0"
              >
                {copiedKey === 'id' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy ID
                  </>
                )}
              </button>
            </div>

            {confirmation.confirmation_message ? (
              <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
                {confirmation.confirmation_message}
              </p>
            ) : null}

            {/* Gated Links */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              {confirmation.whatsapp_group_link ? (
                <a
                  href={confirmation.whatsapp_group_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-5 py-3 min-h-[46px] text-sm shadow-sm transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  Join WhatsApp Group
                </a>
              ) : null}

              {confirmation.external_link ? (
                <div className="flex flex-1 gap-2">
                  <a
                    href={confirmation.external_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#00629B] hover:bg-[#0077BD] text-white font-semibold px-5 py-3 min-h-[46px] text-sm shadow-sm transition-colors"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open Contest Link
                  </a>
                  <button
                    type="button"
                    title="Copy contest link"
                    onClick={() => handleCopy(confirmation.external_link!, 'link')}
                    className="inline-flex items-center justify-center rounded-lg border border-[#1E3A5F] bg-[#0A192F] hover:border-[#38BDF8]/50 px-3.5 min-h-[46px] text-[#F1F5F9] cursor-pointer"
                  >
                    {copiedKey === 'link' ? (
                      <Check className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : (
        <RegistrationFormView
          event={event}
          submitting={submitting}
          serverError={serverError}
          onSubmit={handleSubmit}
        />
      )}
    </Layout>
  );
}
