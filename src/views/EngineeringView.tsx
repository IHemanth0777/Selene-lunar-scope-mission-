import { useMemo } from 'react';
import type { EngineeringThresholds, MissionSite, TimelineState } from '../types/lunar';
import { READINESS_CHECKLIST } from '../data/datasets';
import { evaluateEngineeringRequirements, formatCoord } from '../utils/lunarMath';

interface EngineeringViewProps {
  selectedSite: MissionSite;
  thresholds: EngineeringThresholds;
  checkedIds: string[];
  timeline: TimelineState;
  onSaveThresholds: (next: EngineeringThresholds) => void;
  onToggleChecklist: (id: string) => void;
}

export function EngineeringView({
  selectedSite,
  thresholds,
  checkedIds,
  timeline,
  onSaveThresholds,
  onToggleChecklist,
}: EngineeringViewProps) {
  const sample =
    timeline.status === 'success' && timeline.siteName === selectedSite.name && timeline.samples.length
      ? timeline.samples[0]
      : null;

  const rows = useMemo(
    () => evaluateEngineeringRequirements(thresholds, sample),
    [thresholds, sample],
  );

  return (
    <div className="space-y-6" data-testid="engineering-view">
      <section className="bg-[#0D1626] border border-[#1C2B42] p-5 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-[#EEF3F9]">Engineering Screening Thresholds</h2>
          <p className="text-xs text-[#8A9BB2] mt-0.5">
            Active site: {selectedSite.name} ·{' '}
            <span className="font-mono text-[#8BE8FF]">{formatCoord(selectedSite.lat, selectedSite.lon)}</span>
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <label className="space-y-1.5">
            <span className="text-[#8A9BB2]">Max local slope (°)</span>
            <input
              type="number"
              min={1}
              max={30}
              step={0.5}
              value={thresholds.maxSlopeDeg}
              onChange={(e) => onSaveThresholds({ ...thresholds, maxSlopeDeg: Number(e.target.value) || 8 })}
              className="w-full px-3 py-2 bg-[#080F1C] border border-[#1C2B42] font-mono text-[#EEF3F9]"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-[#8A9BB2]">Min Sun elevation (°)</span>
            <input
              type="number"
              min={-10}
              max={60}
              step={0.5}
              value={thresholds.minSunElDeg}
              onChange={(e) => onSaveThresholds({ ...thresholds, minSunElDeg: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-[#080F1C] border border-[#1C2B42] font-mono text-[#EEF3F9]"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-[#8A9BB2]">Min Earth elevation (°)</span>
            <input
              type="number"
              min={-10}
              max={60}
              step={0.5}
              value={thresholds.minEarthElDeg}
              onChange={(e) => onSaveThresholds({ ...thresholds, minEarthElDeg: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-[#080F1C] border border-[#1C2B42] font-mono text-[#EEF3F9]"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-[#8A9BB2]">Hazard clearance (m)</span>
            <input
              type="number"
              min={10}
              max={1000}
              step={10}
              value={thresholds.hazardRadiusM}
              onChange={(e) => onSaveThresholds({ ...thresholds, hazardRadiusM: Number(e.target.value) || 100 })}
              className="w-full px-3 py-2 bg-[#080F1C] border border-[#1C2B42] font-mono text-[#EEF3F9]"
            />
          </label>
        </div>
      </section>

      <section className="bg-[#0D1626] border border-[#1C2B42] overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-[#1C2B42] flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#EEF3F9]">Evidence-Gated Screening Matrix</h3>
          <span className="text-[11px] text-[#8A9BB2]">
            Missing evidence strictly reports UNKNOWN — never guessed PASS
          </span>
        </div>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[#080F1C] border-b border-[#1C2B42] text-[#8A9BB2]">
              <th className="py-2.5 px-4">Requirement</th>
              <th className="py-2.5 px-4">Threshold</th>
              <th className="py-2.5 px-4">Measured</th>
              <th className="py-2.5 px-4">Result</th>
              <th className="py-2.5 px-4">Evidence / Caveat</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1C2B42]">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="py-3 px-4 font-medium text-[#EEF3F9]">{r.label}</td>
                <td className="py-3 px-4 font-mono text-[#C7D1DE]">{r.thresholdText}</td>
                <td className="py-3 px-4 font-mono text-[#8BE8FF]">{r.measuredText}</td>
                <td className="py-3 px-4 font-mono font-semibold">
                  <span
                    className={
                      r.status === 'PASS'
                        ? 'text-emerald-400'
                        : r.status === 'FAIL'
                          ? 'text-red-400'
                          : 'text-[#E5B85C]'
                    }
                  >
                    {r.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-[#8A9BB2]">
                  <p className="text-[#C7D1DE]">{r.evidenceSource}</p>
                  <p className="text-[11px]">{r.note}</p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="bg-[#0D1626] border border-[#1C2B42] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#EEF3F9]">
            Mission Readiness Checklist ({checkedIds.length} / {READINESS_CHECKLIST.length})
          </h3>
          <span className="text-[11px] text-[#8A9BB2]">Saved automatically in this browser</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          {READINESS_CHECKLIST.map((item) => {
            const checked = checkedIds.includes(item.id);
            return (
              <label
                key={item.id}
                className={`flex items-start gap-2.5 p-3 border cursor-pointer ${
                  checked
                    ? 'bg-[#00D9FF]/10 border-[#00D9FF]/50 text-[#EEF3F9]'
                    : 'bg-[#080F1C] border-[#1C2B42] text-[#C7D1DE]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleChecklist(item.id)}
                  className="mt-0.5 accent-[#00D9FF]"
                />
                <span>{item.label}</span>
              </label>
            );
          })}
        </div>
      </section>
    </div>
  );
}
