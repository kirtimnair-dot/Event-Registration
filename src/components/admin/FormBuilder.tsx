import { useState } from 'react';
import {
  Plus,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  Eye,
  Edit3,
  AlertTriangle,
  X,
} from 'lucide-react';
import type { FormField, FormFieldType, PublicEvent } from '../../types';
import { RegistrationFormView } from '../RegistrationFormView';

interface FormBuilderProps {
  fields: FormField[];
  onChange: (fields: FormField[]) => void;
  existingResponseCount: number;
  previewEvent: PublicEvent;
}

const FIELD_TYPES: { type: FormFieldType; label: string }[] = [
  { type: 'text', label: 'Short Text' },
  { type: 'textarea', label: 'Paragraph' },
  { type: 'email', label: 'Email' },
  { type: 'tel', label: 'Phone' },
  { type: 'select', label: 'Dropdown' },
  { type: 'radio', label: 'Radio (Single Choice)' },
  { type: 'checkbox', label: 'Checkboxes (Multi-Select)' },
];

const OPTION_TYPES: FormFieldType[] = ['select', 'radio', 'checkbox'];

function generateFieldId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `field_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `field_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function FormBuilder({
  fields,
  onChange,
  existingResponseCount,
  previewEvent,
}: FormBuilderProps) {
  const [previewMode, setPreviewMode] = useState(false);
  const [newFieldType, setNewFieldType] = useState<FormFieldType>('text');
  const [pendingDeleteIndex, setPendingDeleteIndex] = useState<number | null>(null);

  const handleAddField = () => {
    const typeLabel = FIELD_TYPES.find((t) => t.type === newFieldType)?.label || 'New Field';
    const needsOptions = OPTION_TYPES.includes(newFieldType);

    const newField: FormField = {
      id: generateFieldId(),
      label: `Untitled ${typeLabel}`,
      type: newFieldType,
      placeholder: '',
      helper_text: '',
      required: false,
      ...(needsOptions ? { options: ['Option 1', 'Option 2'] } : {}),
    };

    onChange([...fields, newField]);
  };

  const updateField = (index: number, patch: Partial<FormField>) => {
    const next = fields.map((f, i) => {
      if (i !== index) return f;
      const updated = { ...f, ...patch };
      if (patch.type && OPTION_TYPES.includes(patch.type) && !updated.options?.length) {
        updated.options = ['Option 1', 'Option 2'];
      }
      return updated;
    });
    onChange(next);
  };

  const moveField = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const duplicateField = (index: number) => {
    const source = fields[index];
    const copy: FormField = {
      ...source,
      id: generateFieldId(),
      label: `${source.label} (Copy)`,
      options: source.options ? [...source.options] : undefined,
    };
    const next = [...fields];
    next.splice(index + 1, 0, copy);
    onChange(next);
  };

  const requestDeleteField = (index: number) => {
    if (existingResponseCount > 0) {
      setPendingDeleteIndex(index);
    } else {
      onChange(fields.filter((_, i) => i !== index));
    }
  };

  const confirmDeleteField = () => {
    if (pendingDeleteIndex === null) return;
    onChange(fields.filter((_, i) => i !== pendingDeleteIndex));
    setPendingDeleteIndex(null);
  };

  const addOption = (fieldIndex: number) => {
    const field = fields[fieldIndex];
    const current = field.options || [];
    updateField(fieldIndex, {
      options: [...current, `Option ${current.length + 1}`],
    });
  };

  const updateOption = (fieldIndex: number, optIndex: number, value: string) => {
    const field = fields[fieldIndex];
    const nextOpts = [...(field.options || [])];
    nextOpts[optIndex] = value;
    updateField(fieldIndex, { options: nextOpts });
  };

  const removeOption = (fieldIndex: number, optIndex: number) => {
    const field = fields[fieldIndex];
    const nextOpts = (field.options || []).filter((_, i) => i !== optIndex);
    updateField(fieldIndex, { options: nextOpts });
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E3A5F] bg-[#0F2238] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={newFieldType}
            onChange={(e) => setNewFieldType(e.target.value as FormFieldType)}
            className="rounded-lg border border-[#1E3A5F] bg-[#0A192F] text-[#F1F5F9] px-3 py-2 text-sm min-h-[40px] focus:outline-none focus:ring-2 focus:ring-[#00B5E2]/40 focus:border-[#00B5E2]"
          >
            {FIELD_TYPES.map((t) => (
              <option key={t.type} value={t.type}>
                {t.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              setPreviewMode(false);
              handleAddField();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#00629B] hover:bg-[#0077BD] text-white px-3.5 py-2 min-h-[40px] text-sm font-semibold transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Field
          </button>
        </div>

        <button
          type="button"
          onClick={() => setPreviewMode((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 min-h-[40px] text-sm font-semibold transition-colors cursor-pointer ${
            previewMode
              ? 'border-[#38BDF8] bg-[#00629B]/30 text-[#38BDF8]'
              : 'border-[#1E3A5F] bg-[#0A192F] text-[#F1F5F9] hover:border-[#38BDF8]/50'
          }`}
        >
          {previewMode ? (
            <>
              <Edit3 className="h-4 w-4" />
              Back to Editor
            </>
          ) : (
            <>
              <Eye className="h-4 w-4" />
              Preview Form
            </>
          )}
        </button>
      </div>

      {/* Delete Warning Modal */}
      {pendingDeleteIndex !== null ? (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-amber-200">
            <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                Delete &ldquo;{fields[pendingDeleteIndex]?.label}&rdquo;?
              </p>
              <p className="text-xs text-amber-200/80 mt-0.5">
                This event already has {existingResponseCount} registration(s). Deleting this field will hide its column from future exports.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPendingDeleteIndex(null)}
              className="rounded-lg border border-[#1E3A5F] bg-[#0F2238] px-3 py-1.5 text-xs font-semibold text-[#F1F5F9] hover:bg-[#0A192F] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDeleteField}
              className="rounded-lg bg-red-600 hover:bg-red-500 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              Delete Field
            </button>
          </div>
        </div>
      ) : null}

      {previewMode ? (
        <div className="rounded-xl border border-[#1E3A5F] bg-[#07111F] p-4 sm:p-6">
          <RegistrationFormView
            event={{ ...previewEvent, form_fields: fields }}
            isPreview
          />
        </div>
      ) : fields.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#1E3A5F] bg-[#0F2238] p-10 text-center text-sm text-[#94A3B8]">
          No fields yet. Use <strong className="text-[#F1F5F9]">+ Add Field</strong> above to build your registration form.
        </div>
      ) : (
        <div className="space-y-3">
          {fields.map((field, index) => {
            const hasOptions = OPTION_TYPES.includes(field.type);

            return (
              <div
                key={field.id}
                className="rounded-xl border border-[#1E3A5F] bg-[#0F2238] p-4 sm:p-5 shadow-sm space-y-4"
              >
                {/* Field Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1E3A5F]">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0A192F] border border-[#1E3A5F] text-xs font-semibold text-[#38BDF8]">
                      {index + 1}
                    </span>
                    <span className="text-xs font-mono text-[#94A3B8]/80">
                      id: {field.id}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="Move up"
                      disabled={index === 0}
                      onClick={() => moveField(index, -1)}
                      className="rounded-md p-1.5 text-[#94A3B8] hover:bg-[#0A192F] hover:text-[#38BDF8] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      title="Move down"
                      disabled={index === fields.length - 1}
                      onClick={() => moveField(index, 1)}
                      className="rounded-md p-1.5 text-[#94A3B8] hover:bg-[#0A192F] hover:text-[#38BDF8] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      title="Duplicate field"
                      onClick={() => duplicateField(index)}
                      className="rounded-md p-1.5 text-[#94A3B8] hover:bg-[#0A192F] hover:text-[#38BDF8] cursor-pointer"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      title="Delete field"
                      onClick={() => requestDeleteField(index)}
                      className="rounded-md p-1.5 text-red-400 hover:bg-red-500/15 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Field Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                      Question Label
                    </label>
                    <input
                      type="text"
                      value={field.label}
                      onChange={(e) => updateField(index, { label: e.target.value })}
                      className="w-full rounded-lg border border-[#1E3A5F] bg-[#0A192F] text-[#F1F5F9] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00B5E2]/40 focus:border-[#00B5E2]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                      Field Type
                    </label>
                    <select
                      value={field.type}
                      onChange={(e) =>
                        updateField(index, { type: e.target.value as FormFieldType })
                      }
                      className="w-full rounded-lg border border-[#1E3A5F] bg-[#0A192F] text-[#F1F5F9] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00B5E2]/40 focus:border-[#00B5E2]"
                    >
                      {FIELD_TYPES.map((t) => (
                        <option key={t.type} value={t.type}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                      Placeholder (optional)
                    </label>
                    <input
                      type="text"
                      value={field.placeholder || ''}
                      onChange={(e) => updateField(index, { placeholder: e.target.value })}
                      className="w-full rounded-lg border border-[#1E3A5F] bg-[#0A192F] text-[#F1F5F9] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00B5E2]/40 focus:border-[#00B5E2]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                      Helper Text (optional)
                    </label>
                    <input
                      type="text"
                      value={field.helper_text || ''}
                      onChange={(e) => updateField(index, { helper_text: e.target.value })}
                      className="w-full rounded-lg border border-[#1E3A5F] bg-[#0A192F] text-[#F1F5F9] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00B5E2]/40 focus:border-[#00B5E2]"
                    />
                  </div>
                </div>

                {/* Options Editor for Select / Radio / Checkbox */}
                {hasOptions ? (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#94A3B8]">Options</span>
                      <button
                        type="button"
                        onClick={() => addOption(index)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#38BDF8] hover:text-[#00B5E2] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Option
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {(field.options || []).map((opt, optIdx) => (
                        <div key={optIdx} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => updateOption(index, optIdx, e.target.value)}
                            className="flex-1 rounded-lg border border-[#1E3A5F] bg-[#0A192F] text-[#F1F5F9] px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#00B5E2]/40"
                          />
                          <button
                            type="button"
                            onClick={() => removeOption(index, optIdx)}
                            disabled={(field.options || []).length <= 1}
                            className="rounded-md p-1.5 text-[#94A3B8] hover:text-red-400 disabled:opacity-30 cursor-pointer"
                            title="Remove option"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {/* Required Toggle */}
                <div className="flex items-center justify-end pt-1">
                  <label className="inline-flex items-center gap-2 text-sm text-[#F1F5F9] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={field.required}
                      onChange={(e) => updateField(index, { required: e.target.checked })}
                      className="h-4 w-4 rounded accent-[#00B5E2]"
                    />
                    Required
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
