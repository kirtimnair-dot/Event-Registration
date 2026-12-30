import type { AnswerValue, FormField } from '../types';

interface DynamicFormFieldProps {
  field: FormField;
  value: AnswerValue | undefined;
  error?: string;
  disabled?: boolean;
  onChange: (fieldId: string, value: AnswerValue) => void;
}

export function DynamicFormField({
  field,
  value,
  error,
  disabled = false,
  onChange,
}: DynamicFormFieldProps) {
  const stringValue = typeof value === 'string' ? value : '';
  const arrayValue = Array.isArray(value) ? value : [];

  const baseInputClass =
    'w-full rounded-lg border bg-[#0A192F] px-3.5 py-2.5 text-sm sm:text-base text-[#F1F5F9] placeholder:text-[#94A3B8]/60 transition-colors focus:outline-none focus:ring-2 focus:ring-[#00B5E2]/40 focus:border-[#00B5E2] disabled:bg-[#07111F] disabled:text-[#94A3B8]/50';
  const borderClass = error ? 'border-red-500/80' : 'border-[#1E3A5F]';

  const handleCheckboxToggle = (option: string) => {
    if (disabled) return;
    const exists = arrayValue.includes(option);
    const next = exists
      ? arrayValue.filter((item) => item !== option)
      : [...arrayValue, option];
    onChange(field.id, next);
  };

  return (
    <div
      className={`rounded-xl border bg-[#0F2238] p-5 sm:p-6 shadow-sm transition-colors ${
        error ? 'border-red-500/60 ring-1 ring-red-500/30' : 'border-[#1E3A5F]'
      }`}
    >
      <label
        htmlFor={field.id}
        className="block text-sm sm:text-base font-medium text-[#F1F5F9] mb-1"
      >
        {field.label}
        {field.required ? (
          <span className="ml-1 text-red-400" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>

      {field.helper_text ? (
        <p className="text-xs sm:text-sm text-[#94A3B8] mb-3">{field.helper_text}</p>
      ) : (
        <div className="mb-2.5" />
      )}

      {(field.type === 'text' || field.type === 'email' || field.type === 'tel') && (
        <input
          id={field.id}
          type={field.type}
          value={stringValue}
          disabled={disabled}
          placeholder={field.placeholder || ''}
          onChange={(e) => onChange(field.id, e.target.value)}
          className={`${baseInputClass} ${borderClass} min-h-[44px]`}
        />
      )}

      {field.type === 'textarea' && (
        <textarea
          id={field.id}
          rows={3}
          value={stringValue}
          disabled={disabled}
          placeholder={field.placeholder || ''}
          onChange={(e) => onChange(field.id, e.target.value)}
          className={`${baseInputClass} ${borderClass}`}
        />
      )}

      {field.type === 'select' && (
        <select
          id={field.id}
          value={stringValue}
          disabled={disabled}
          onChange={(e) => onChange(field.id, e.target.value)}
          className={`${baseInputClass} ${borderClass} min-h-[44px]`}
        >
          <option value="">{field.placeholder || 'Select an option'}</option>
          {(field.options || []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      )}

      {field.type === 'radio' && (
        <div className="space-y-2 pt-1" role="radiogroup" aria-labelledby={field.id}>
          {(field.options || []).map((opt) => {
            const checked = stringValue === opt;
            return (
              <label
                key={opt}
                className={`flex items-center gap-3 rounded-lg border px-3.5 py-2.5 min-h-[44px] cursor-pointer transition-colors ${
                  checked
                    ? 'border-[#00B5E2] bg-[#00629B]/20 text-[#F1F5F9]'
                    : 'border-[#1E3A5F] bg-[#0A192F]/60 hover:bg-[#0A192F] text-[#F1F5F9]'
                } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                <input
                  type="radio"
                  name={field.id}
                  value={opt}
                  checked={checked}
                  disabled={disabled}
                  onChange={() => onChange(field.id, opt)}
                  className="h-4 w-4 accent-[#00B5E2]"
                />
                <span className="text-sm sm:text-base">{opt}</span>
              </label>
            );
          })}
        </div>
      )}

      {field.type === 'checkbox' && (
        <div className="space-y-2 pt-1">
          {(field.options || []).map((opt) => {
            const checked = arrayValue.includes(opt);
            return (
              <label
                key={opt}
                className={`flex items-center gap-3 rounded-lg border px-3.5 py-2.5 min-h-[44px] cursor-pointer transition-colors ${
                  checked
                    ? 'border-[#00B5E2] bg-[#00629B]/20 text-[#F1F5F9]'
                    : 'border-[#1E3A5F] bg-[#0A192F]/60 hover:bg-[#0A192F] text-[#F1F5F9]'
                } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                <input
                  type="checkbox"
                  value={opt}
                  checked={checked}
                  disabled={disabled}
                  onChange={() => handleCheckboxToggle(opt)}
                  className="h-4 w-4 rounded accent-[#00B5E2]"
                />
                <span className="text-sm sm:text-base">{opt}</span>
              </label>
            );
          })}
        </div>
      )}

      {error ? (
        <p className="mt-2 text-xs sm:text-sm font-medium text-red-400" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
