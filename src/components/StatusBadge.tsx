import type { EventStatus } from '../types';

interface StatusBadgeProps {
  status: EventStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const styles: Record<EventStatus, string> = {
    Open: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    Full: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    Closed: 'bg-slate-500/15 text-[#94A3B8] border-[#1E3A5F]',
  };

  const dotStyles: Record<EventStatus, string> = {
    Open: 'bg-emerald-400',
    Full: 'bg-amber-400',
    Closed: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotStyles[status]}`} />
      {status}
    </span>
  );
}
