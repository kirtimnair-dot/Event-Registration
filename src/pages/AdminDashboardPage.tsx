import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Copy,
  Trash2,
  Save,
  LogOut,
  Loader2,
  CheckCircle2,
  AlertCircle,
  FileText,
  Sliders,
  BarChart3,
  QrCode,
  ExternalLink,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { FormBuilder } from '../components/admin/FormBuilder';
import { ResponsesTab } from '../components/admin/ResponsesTab';
import { ShareQrTab } from '../components/admin/ShareQrTab';
import { siteConfig } from '../config/site';
import { supabase } from '../lib/supabase';
import { slugify } from '../lib/validation';
import type { EventRecord, FormField, PublicEvent, RegistrationRecord } from '../types';

type AdminTab = 'details' | 'builder' | 'responses' | 'share';

function toLocalDatetimeInput(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function fromLocalDatetimeInput(val: string): string {
  if (!val) return new Date().toISOString();
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

const STARTER_FIELDS: FormField[] = [
  {
    id: 'field_full_name',
    label: 'Full Name',
    type: 'text',
    placeholder: 'Enter your full name',
    required: true,
  },
  {
    id: 'field_email',
    label: 'Email Address',
    type: 'email',
    placeholder: 'you@example.com',
    required: true,
  },
  {
    id: 'field_roll_no',
    label: 'Roll No / PRN',
    type: 'text',
    placeholder: 'e.g., 2024PE0123',
    required: true,
  },
];

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<EventRecord | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('details');
  const [showMarkdownPreview, setShowMarkdownPreview] = useState(false);

  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingResponses, setLoadingResponses] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    document.title = `Admin Console · ${siteConfig.titleSuffix}`;
  }, []);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchEvents = useCallback(async (selectEventId?: string) => {
    setLoadingEvents(true);
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      showToast('error', `Failed to load events: ${error.message}`);
      setLoadingEvents(false);
      return;
    }

    const list = (data as EventRecord[]) || [];
    setEvents(list);

    const targetId = selectEventId || selectedId || list[0]?.id || null;
    if (targetId) {
      const found = list.find((e) => e.id === targetId) || list[0] || null;
      setSelectedId(found?.id || null);
      setDraft(found ? structuredClone(found) : null);
    } else {
      setSelectedId(null);
      setDraft(null);
    }
    setLoadingEvents(false);
  }, [selectedId]);

  useEffect(() => {
    fetchEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchRegistrations = useCallback(async (eventId: string) => {
    setLoadingResponses(true);
    const { data, error } = await supabase
      .from('registrations')
      .select('*')
      .eq('event_id', eventId)
      .order('created_at', { ascending: false });

    if (error) {
      showToast('error', `Failed to load responses: ${error.message}`);
    } else {
      setRegistrations((data as RegistrationRecord[]) || []);
    }
    setLoadingResponses(false);
  }, []);

  useEffect(() => {
    if (selectedId) {
      fetchRegistrations(selectedId);
    } else {
      setRegistrations([]);
    }
  }, [selectedId, fetchRegistrations]);

  const selectEvent = (ev: EventRecord) => {
    setSelectedId(ev.id);
    setDraft(structuredClone(ev));
  };

  const handleCreateEvent = async () => {
    const now = new Date();
    const eventDate = new Date(now.getTime() + 14 * 86400000).toISOString();
    const deadlineDate = new Date(now.getTime() + 12 * 86400000).toISOString();
    const uniqueSuffix = Date.now().toString(36).slice(-4);

    const payload = {
      title: 'New Event',
      slug: `new-event-${uniqueSuffix}`,
      description: 'Short description of the event.',
      rules_markdown: '### Guidelines\n- Bring your valid ID card.',
      event_date: eventDate,
      registration_deadline: deadlineDate,
      max_seats: 100,
      is_open: true,
      form_fields: STARTER_FIELDS,
      confirmation_message:
        'Your registration is confirmed! Please join the WhatsApp group below for updates.',
      whatsapp_group_link: '',
      external_link: '',
    };

    const { data, error } = await supabase
      .from('events')
      .insert(payload)
      .select()
      .single();

    if (error) {
      showToast('error', `Could not create event: ${error.message}`);
      return;
    }

    const created = data as EventRecord;
    showToast('success', 'Created new event.');
    setActiveTab('details');
    await fetchEvents(created.id);
  };

  const handleDuplicateEvent = async (ev: EventRecord) => {
    const uniqueSuffix = Date.now().toString(36).slice(-4);
    const payload = {
      title: `${ev.title} (Copy)`,
      slug: `${ev.slug}-copy-${uniqueSuffix}`,
      description: ev.description,
      rules_markdown: ev.rules_markdown,
      event_date: ev.event_date,
      registration_deadline: ev.registration_deadline,
      max_seats: ev.max_seats,
      is_open: false,
      form_fields: ev.form_fields,
      confirmation_message: ev.confirmation_message,
      whatsapp_group_link: ev.whatsapp_group_link,
      external_link: ev.external_link,
    };

    const { data, error } = await supabase
      .from('events')
      .insert(payload)
      .select()
      .single();

    if (error) {
      showToast('error', `Could not duplicate event: ${error.message}`);
      return;
    }

    const created = data as EventRecord;
    showToast('success', `Duplicated "${ev.title}".`);
    await fetchEvents(created.id);
  };

  const handleDeleteEvent = async (ev: EventRecord) => {
    if (
      !window.confirm(
        `Delete "${ev.title}"? This will permanently delete the event and all its registrations.`
      )
    ) {
      return;
    }

    const { error } = await supabase.from('events').delete().eq('id', ev.id);
    if (error) {
      showToast('error', `Delete failed: ${error.message}`);
      return;
    }

    showToast('success', `Deleted "${ev.title}".`);
    await fetchEvents(events.find((item) => item.id !== ev.id)?.id);
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);

    const cleanSlug = slugify(draft.slug || draft.title);
    if (!cleanSlug) {
      showToast('error', 'A valid URL slug is required.');
      setSaving(false);
      return;
    }

    const { data, error } = await supabase
      .from('events')
      .update({
        title: draft.title.trim() || 'Untitled Event',
        slug: cleanSlug,
        description: draft.description,
        rules_markdown: draft.rules_markdown,
        event_date: draft.event_date,
        registration_deadline: draft.registration_deadline,
        max_seats: Math.max(1, Number(draft.max_seats) || 1),
        is_open: draft.is_open,
        form_fields: draft.form_fields,
        confirmation_message: draft.confirmation_message,
        whatsapp_group_link: draft.whatsapp_group_link?.trim() || null,
        external_link: draft.external_link?.trim() || null,
      })
      .eq('id', draft.id)
      .select()
      .single();

    if (error) {
      showToast('error', `Save failed: ${error.message}`);
      setSaving(false);
      return;
    }

    const updated = data as EventRecord;
    setEvents((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    setDraft(structuredClone(updated));
    setSaving(false);
    showToast('success', 'Event saved successfully.');
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/admin/login', { replace: true });
  };

  const previewEvent: PublicEvent | null = draft
    ? {
        ...draft,
        registered_count: registrations.length,
        seats_remaining: Math.max(0, draft.max_seats - registrations.length),
      }
    : null;

  const inputClass =
    'w-full rounded-lg border border-[#1E3A5F] bg-[#0A192F] text-[#F1F5F9] placeholder:text-[#94A3B8]/60 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00B5E2]/40 focus:border-[#00B5E2]';

  return (
    <Layout maxWidthClass="max-w-7xl">
      <div className="space-y-6">
        {/* Top Admin Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#16324F]">
          <div>
            <h1 className="text-2xl font-bold text-[#F1F5F9]">Admin Console</h1>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              Create events, customize form fields, manage responses, and generate QR codes.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCreateEvent}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00629B] hover:bg-[#0077BD] text-white px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              New Event
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3A5F] bg-[#0F2238] hover:border-[#38BDF8]/50 text-[#F1F5F9] px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Toast Notification */}
        {toast ? (
          <div
            role="status"
            className={`rounded-xl border px-4 py-3 text-sm flex items-center gap-2 ${
              toast.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-red-500/40 bg-red-500/10 text-red-200'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        ) : null}

        {loadingEvents ? (
          <div className="flex items-center justify-center py-20 text-sm text-[#94A3B8] gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-[#38BDF8]" />
            Loading events...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Sidebar: Event Manager */}
            <aside className="lg:col-span-4 xl:col-span-3 space-y-2.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8] px-1">
                Events ({events.length})
              </div>

              {events.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#1E3A5F] bg-[#0F2238] p-6 text-center text-xs text-[#94A3B8]">
                  No events yet. Click <strong className="text-[#F1F5F9]">+ New Event</strong> to create one.
                </div>
              ) : (
                <div className="space-y-2">
                  {events.map((ev) => {
                    const isSelected = ev.id === selectedId;
                    return (
                      <div
                        key={ev.id}
                        className={`rounded-xl border p-3.5 transition-all ${
                          isSelected
                            ? 'border-[#38BDF8] bg-[#0F2238] shadow-sm ring-1 ring-[#38BDF8]/30'
                            : 'border-[#1E3A5F] bg-[#0F2238]/70 hover:border-[#38BDF8]/40'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => selectEvent(ev)}
                          className="w-full text-left cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm text-[#F1F5F9] truncate">
                              {ev.title}
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                ev.is_open
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'bg-slate-500/20 text-[#94A3B8]'
                              }`}
                            >
                              {ev.is_open ? 'Open' : 'Closed'}
                            </span>
                          </div>
                          <div className="text-xs font-mono text-[#94A3B8]/80 mt-0.5 truncate">
                            /events/{ev.slug}
                          </div>
                        </button>

                        <div className="flex items-center gap-1 mt-2.5 pt-2 border-t border-[#1E3A5F]">
                          <button
                            type="button"
                            onClick={() => selectEvent(ev)}
                            className="text-xs font-medium text-[#38BDF8] hover:text-[#00B5E2] px-2 py-1 rounded hover:bg-[#0A192F] cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateEvent(ev)}
                            className="inline-flex items-center gap-1 text-xs text-[#94A3B8] hover:text-[#F1F5F9] px-2 py-1 rounded hover:bg-[#0A192F] cursor-pointer"
                          >
                            <Copy className="h-3 w-3" />
                            Duplicate
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteEvent(ev)}
                            className="inline-flex items-center gap-1 text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded hover:bg-red-500/10 ml-auto cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </aside>

            {/* Main Editor Workspace */}
            <section className="lg:col-span-8 xl:col-span-9 space-y-4">
              {!draft || !previewEvent ? (
                <div className="rounded-xl border border-dashed border-[#1E3A5F] bg-[#0F2238] p-12 text-center text-sm text-[#94A3B8]">
                  Select an event from the list or create a new one.
                </div>
              ) : (
                <>
                  {/* Event Action Bar & Tabs */}
                  <div className="rounded-xl border border-[#1E3A5F] bg-[#0F2238] p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'details', label: 'Event Details', icon: FileText },
                          { id: 'builder', label: 'Form Builder', icon: Sliders },
                          {
                            id: 'responses',
                            label: `Responses (${registrations.length})`,
                            icon: BarChart3,
                          },
                          { id: 'share', label: 'Share / QR', icon: QrCode },
                        ] as const
                      ).map((tab) => {
                        const Icon = tab.icon;
                        const active = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#00629B] text-white'
                                : 'text-[#94A3B8] hover:bg-[#0A192F] hover:text-[#F1F5F9]'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={`/events/${draft.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#1E3A5F] bg-[#0A192F] hover:border-[#38BDF8]/50 px-3 py-2 text-xs sm:text-sm font-medium text-[#F1F5F9]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Live Form
                      </a>
                      {activeTab === 'details' || activeTab === 'builder' ? (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={handleSave}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#00629B] hover:bg-[#0077BD] disabled:bg-[#1E3A5F] text-white px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                        >
                          {saving ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Save className="h-4 w-4" />
                          )}
                          {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {/* Tab Content */}
                  {activeTab === 'details' && (
                    <div className="rounded-xl border border-[#1E3A5F] bg-[#0F2238] p-5 sm:p-6 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#1E3A5F]">
                        <div>
                          <h2 className="text-base font-bold text-[#F1F5F9]">
                            Event Metadata &amp; Settings
                          </h2>
                          <p className="text-xs text-[#94A3B8]">
                            Changes take effect immediately after clicking Save Changes.
                          </p>
                        </div>

                        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none rounded-lg border border-[#1E3A5F] px-3.5 py-2 bg-[#0A192F]">
                          <input
                            type="checkbox"
                            checked={draft.is_open}
                            onChange={(e) =>
                              setDraft({ ...draft, is_open: e.target.checked })
                            }
                            className="h-4 w-4 rounded accent-[#00B5E2]"
                          />
                          <span className="text-sm font-semibold text-[#F1F5F9]">
                            Accepting Responses
                          </span>
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                            Event Title
                          </label>
                          <input
                            type="text"
                            value={draft.title}
                            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                            URL Slug (`/events/slug`)
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={draft.slug}
                              onChange={(e) =>
                                setDraft({ ...draft, slug: e.target.value })
                              }
                              className={`${inputClass} font-mono`}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setDraft({ ...draft, slug: slugify(draft.title) })
                              }
                              className="rounded-lg border border-[#1E3A5F] bg-[#0A192F] px-2.5 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#38BDF8] cursor-pointer"
                            >
                              Auto
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                            Event Date &amp; Time
                          </label>
                          <input
                            type="datetime-local"
                            value={toLocalDatetimeInput(draft.event_date)}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                event_date: fromLocalDatetimeInput(e.target.value),
                              })
                            }
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                            Registration Deadline
                          </label>
                          <input
                            type="datetime-local"
                            value={toLocalDatetimeInput(draft.registration_deadline)}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                registration_deadline: fromLocalDatetimeInput(
                                  e.target.value
                                ),
                              })
                            }
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                            Max Seats
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={draft.max_seats}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                max_seats: parseInt(e.target.value, 10) || 1,
                              })
                            }
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                          Short Description
                        </label>
                        <textarea
                          rows={2}
                          value={draft.description}
                          onChange={(e) =>
                            setDraft({ ...draft, description: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>

                      {/* Rules Markdown + Live Preview */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="block text-xs font-medium text-[#94A3B8]">
                            Rules &amp; Guidelines (Markdown)
                          </label>
                          <button
                            type="button"
                            onClick={() => setShowMarkdownPreview((p) => !p)}
                            className="text-xs font-semibold text-[#38BDF8] hover:text-[#00B5E2] cursor-pointer"
                          >
                            {showMarkdownPreview ? 'Edit Markdown' : 'Live Preview'}
                          </button>
                        </div>

                        {showMarkdownPreview ? (
                          <div className="rounded-lg border border-[#1E3A5F] bg-[#0A192F] p-4 min-h-[140px]">
                            <MarkdownRenderer content={draft.rules_markdown} />
                          </div>
                        ) : (
                          <textarea
                            rows={6}
                            value={draft.rules_markdown}
                            onChange={(e) =>
                              setDraft({ ...draft, rules_markdown: e.target.value })
                            }
                            className={`${inputClass} font-mono text-xs sm:text-sm`}
                          />
                        )}
                      </div>

                      {/* Post-Submission Gated Details */}
                      <div className="pt-4 border-t border-[#1E3A5F] space-y-4">
                        <h3 className="text-sm font-bold text-[#F1F5F9]">
                          Post-Submission Confirmation &amp; Gated Links
                        </h3>
                        <div>
                          <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                            Confirmation Message
                          </label>
                          <textarea
                            rows={2}
                            value={draft.confirmation_message}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                confirmation_message: e.target.value,
                              })
                            }
                            className={inputClass}
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                              WhatsApp Group Invite Link (revealed after submit)
                            </label>
                            <input
                              type="url"
                              placeholder="https://chat.whatsapp.com/..."
                              value={draft.whatsapp_group_link || ''}
                              onChange={(e) =>
                                setDraft({
                                  ...draft,
                                  whatsapp_group_link: e.target.value,
                                })
                              }
                              className={inputClass}
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                              External / Contest Link (revealed after submit)
                            </label>
                            <input
                              type="url"
                              placeholder="https://www.hackerrank.com/..."
                              value={draft.external_link || ''}
                              onChange={(e) =>
                                setDraft({ ...draft, external_link: e.target.value })
                              }
                              className={inputClass}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'builder' && (
                    <FormBuilder
                      fields={draft.form_fields}
                      onChange={(nextFields) =>
                        setDraft({ ...draft, form_fields: nextFields })
                      }
                      existingResponseCount={registrations.length}
                      previewEvent={previewEvent}
                    />
                  )}

                  {activeTab === 'responses' && (
                    <ResponsesTab
                      event={draft}
                      registrations={registrations}
                      loading={loadingResponses}
                      onRefresh={() => fetchRegistrations(draft.id)}
                    />
                  )}

                  {activeTab === 'share' && (
                    <ShareQrTab slug={draft.slug} title={draft.title} />
                  )}
                </>
              )}
            </section>
          </div>
        )}
      </div>
    </Layout>
  );
}
