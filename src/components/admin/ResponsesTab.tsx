import { useMemo, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Search,
  Pencil,
  Trash2,
  X,
  Check,
  Loader2,
} from 'lucide-react';
import type { AnswerValue, EventRecord, RegistrationRecord } from '../../types';
import {
  exportRegistrationsToCsv,
  exportRegistrationsToXlsx,
  formatAnswerValue,
} from '../../lib/export';
import { supabase } from '../../lib/supabase';

interface ResponsesTabProps {
  event: EventRecord;
  registrations: RegistrationRecord[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

export function ResponsesTab({
  event,
  registrations,
  loading,
  onRefresh,
}: ResponsesTabProps) {
  const [search, setSearch] = useState('');
  const [editingRow, setEditingRow] = useState<RegistrationRecord | null>(null);
  const [editEmail, setEditEmail] = useState('');
  const [editRollNo, setEditRollNo] = useState('');
  const [editAnswers, setEditAnswers] = useState<Record<string, AnswerValue>>({});
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const seatsRemaining = Math.max(0, event.max_seats - registrations.length);

  // Quick summary counts for select / radio fields
  const choiceSummaries = useMemo(() => {
    const choiceFields = event.form_fields.filter(
      (f) => f.type === 'select' || f.type === 'radio'
    );

    return choiceFields.map((field) => {
      const counts: Record<string, number> = {};
      for (const opt of field.options || []) {
        counts[opt] = 0;
      }
      for (const reg of registrations) {
        const val = reg.answers?.[field.id];
        if (typeof val === 'string' && val) {
          counts[val] = (counts[val] || 0) + 1;
        }
      }
      return {
        field,
        entries: Object.entries(counts).sort((a, b) => b[1] - a[1]),
      };
    });
  }, [event.form_fields, registrations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return registrations;
    return registrations.filter((reg) => {
      if (reg.email.toLowerCase().includes(q)) return true;
      if (reg.roll_no.toLowerCase().includes(q)) return true;
      return Object.values(reg.answers || {}).some((val) =>
        formatAnswerValue(val).toLowerCase().includes(q)
      );
    });
  }, [registrations, search]);

  const openEditModal = (reg: RegistrationRecord) => {
    setEditingRow(reg);
    setEditEmail(reg.email);
    setEditRollNo(reg.roll_no);
    setEditAnswers({ ...(reg.answers || {}) });
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRow) return;
    setSavingEdit(true);
    setEditError(null);

    const { error } = await supabase
      .from('registrations')
      .update({
        email: editEmail.trim(),
        roll_no: editRollNo.trim(),
        answers: editAnswers,
      })
      .eq('id', editingRow.id);

    if (error) {
      setEditError(error.message);
      setSavingEdit(false);
      return;
    }

    setSavingEdit(false);
    setEditingRow(null);
    await onRefresh();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this registration? This frees up 1 seat.')) return;
    setDeletingId(id);
    await supabase.from('registrations').delete().eq('id', id);
    setDeletingId(null);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Stats + Export Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-[#1E3A5F] bg-[#0F2238] p-4">
          <div className="text-xs font-medium text-[#94A3B8]">Total Responses</div>
          <div className="text-2xl font-bold text-[#F1F5F9] mt-1">
            {registrations.length}
          </div>
        </div>
        <div className="rounded-xl border border-[#1E3A5F] bg-[#0F2238] p-4">
          <div className="text-xs font-medium text-[#94A3B8]">Seats Remaining</div>
          <div className="text-2xl font-bold text-[#38BDF8] mt-1">
            {seatsRemaining}{' '}
            <span className="text-sm font-normal text-[#94A3B8]">/ {event.max_seats}</span>
          </div>
        </div>
        <div className="rounded-xl border border-[#1E3A5F] bg-[#0F2238] p-4 flex flex-col justify-center gap-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void exportRegistrationsToXlsx(event, registrations)}
              disabled={registrations.length === 0}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#00629B] hover:bg-[#0077BD] disabled:bg-[#1E3A5F] disabled:text-[#94A3B8]/50 text-white px-3 py-2 text-xs font-semibold cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export .xlsx
            </button>
            <button
              type="button"
              onClick={() => exportRegistrationsToCsv(event, registrations)}
              disabled={registrations.length === 0}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#1E3A5F] bg-[#0A192F] hover:border-[#38BDF8]/50 disabled:opacity-40 text-[#F1F5F9] px-3 py-2 text-xs font-semibold cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>
        </div>
      </div>

      {/* Summary Bars for Select / Radio fields */}
      {choiceSummaries.length > 0 && registrations.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {choiceSummaries.map(({ field, entries }) => (
            <div
              key={field.id}
              className="rounded-xl border border-[#1E3A5F] bg-[#0F2238] p-4 space-y-2.5"
            >
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                {field.label}
              </h3>
              <div className="space-y-2">
                {entries.map(([option, count]) => {
                  const pct =
                    registrations.length > 0
                      ? Math.round((count / registrations.length) * 100)
                      : 0;
                  return (
                    <div key={option} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#F1F5F9] truncate pr-2">{option}</span>
                        <span className="font-semibold text-[#38BDF8] shrink-0">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#0A192F] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#00B5E2]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {/* Search Bar */}
      <div className="relative">
        <Search className="h-4 w-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by email, Roll No / PRN, or any answer..."
          className="w-full rounded-lg border border-[#1E3A5F] bg-[#0F2238] text-[#F1F5F9] placeholder:text-[#94A3B8]/60 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#00B5E2]/40 focus:border-[#00B5E2]"
        />
      </div>

      {/* Responses Table */}
      {loading ? (
        <div className="flex items-center justify-center py-12 text-sm text-[#94A3B8] gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-[#38BDF8]" />
          Loading responses...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#1E3A5F] bg-[#0F2238] p-10 text-center text-sm text-[#94A3B8]">
          {registrations.length === 0
            ? 'No registrations received yet.'
            : 'No registrations match your search.'}
        </div>
      ) : (
        <div className="rounded-xl border border-[#1E3A5F] bg-[#0F2238] overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#1E3A5F] text-xs sm:text-sm">
              <thead className="bg-[#0A192F] text-left text-xs font-semibold text-[#94A3B8]">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">Email</th>
                  <th className="px-4 py-3 whitespace-nowrap">Roll No / PRN</th>
                  {event.form_fields.map((f) => (
                    <th key={f.id} className="px-4 py-3 whitespace-nowrap">
                      {f.label}
                    </th>
                  ))}
                  <th className="px-4 py-3 whitespace-nowrap">Submitted</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E3A5F]/60">
                {filtered.map((reg) => (
                  <tr key={reg.id} className="hover:bg-[#0A192F]/50">
                    <td className="px-4 py-3 font-medium text-[#F1F5F9] whitespace-nowrap">
                      {reg.email}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#38BDF8] whitespace-nowrap">
                      {reg.roll_no}
                    </td>
                    {event.form_fields.map((f) => (
                      <td key={f.id} className="px-4 py-3 text-[#94A3B8] max-w-[220px] truncate">
                        {formatAnswerValue(reg.answers?.[f.id]) || '—'}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-[#94A3B8] whitespace-nowrap">
                      {new Date(reg.created_at).toLocaleDateString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(reg)}
                          title="Edit submission"
                          className="rounded p-1.5 text-[#94A3B8] hover:bg-[#0A192F] hover:text-[#38BDF8] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === reg.id}
                          onClick={() => handleDelete(reg.id)}
                          title="Delete submission"
                          className="rounded p-1.5 text-[#94A3B8] hover:bg-red-500/15 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Registration Modal */}
      {editingRow ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-[#0F2238] shadow-xl border border-[#1E3A5F] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1E3A5F] pb-3">
              <h3 className="text-lg font-bold text-[#F1F5F9]">Edit Registration</h3>
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                className="rounded-md p-1 text-[#94A3B8] hover:bg-[#0A192F] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editError ? (
              <div className="rounded-lg bg-red-500/10 border border-red-500/40 p-3 text-xs text-red-200">
                {editError}
              </div>
            ) : null}

            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                  Canonical Email
                </label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#1E3A5F] bg-[#0A192F] text-[#F1F5F9] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                  Canonical Roll No / PRN
                </label>
                <input
                  type="text"
                  required
                  value={editRollNo}
                  onChange={(e) => setEditRollNo(e.target.value)}
                  className="w-full rounded-lg border border-[#1E3A5F] bg-[#0A192F] text-[#F1F5F9] px-3 py-2 text-sm"
                />
              </div>

              {event.form_fields.map((f) => {
                const val = editAnswers[f.id];
                const strVal = Array.isArray(val) ? val.join(', ') : val || '';
                return (
                  <div key={f.id}>
                    <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                      {f.label}
                    </label>
                    <input
                      type="text"
                      value={strVal}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setEditAnswers((prev) => ({
                          ...prev,
                          [f.id]:
                            f.type === 'checkbox'
                              ? raw
                                  .split(',')
                                  .map((s) => s.trim())
                                  .filter(Boolean)
                              : raw,
                        }));
                      }}
                      className="w-full rounded-lg border border-[#1E3A5F] bg-[#0A192F] text-[#F1F5F9] px-3 py-2 text-sm"
                    />
                  </div>
                );
              })}

              <div className="flex justify-end gap-2 pt-3 border-t border-[#1E3A5F]">
                <button
                  type="button"
                  onClick={() => setEditingRow(null)}
                  className="rounded-lg border border-[#1E3A5F] bg-[#0A192F] px-4 py-2 text-sm font-medium text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#00629B] hover:bg-[#0077BD] text-white px-4 py-2 text-sm font-semibold cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
