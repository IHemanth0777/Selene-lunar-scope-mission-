import type { MissionStatus } from '../../types/lunar';
import { STATUS_META } from '../../data/missions';

interface StatusLabelProps {
  status: MissionStatus;
  compact?: boolean;
}

export function StatusLabel({ status, compact = false }: StatusLabelProps) {
  const meta = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 ${compact ? 'text-[11px]' : 'text-xs'} font-medium text-[#C7D1DE] whitespace-nowrap`}>
      <span
        className="w-2 h-2 rounded-full shrink-0"
        style={{ backgroundColor: meta.color }}
        aria-hidden="true"
      />
      <span className={meta.textClass}>{status}</span>
    </span>
  );
}
