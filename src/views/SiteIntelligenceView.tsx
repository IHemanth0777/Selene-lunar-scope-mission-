import { useMemo } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import type { MissionSite, TimelineState } from '../types/lunar';
import { MISSIONS } from '../data/missions';
import { computeNearbySites, formatCoord, haversineLunarKm } from '../utils/lunarMath';
import { MoonViewport } from '../components/three/MoonViewport';
import { StatusLabel } from '../components/ui/StatusLabel';

interface SiteIntelligenceViewProps {
  selectedSite: MissionSite;
  comparisonSite: MissionSite;
  timeline: TimelineState;
  reducedMotion: boolean;
  onSelectSite: (site: MissionSite) => void;
  onSelectComparison: (site: MissionSite) => void;
  onSwapSites: () => void;
}

export function SiteIntelligenceView({
  selectedSite,
  comparisonSite,
  timeline,
  reducedMotion,
  onSelectSite,
  onSelectComparison,
  onSwapSites,
}: SiteIntelligenceViewProps) {
  const distKm = useMemo(
    () => haversineLunarKm(selectedSite.lat, selectedSite.lon, comparisonSite.lat, comparisonSite.lon),
    [selectedSite, comparisonSite],
  );
  const nearby = useMemo(() => computeNearbySites(selectedSite, MISSIONS, 5), [selectedSite]);
  const sample =
    timeline.status === 'success' && timeline.siteName === selectedSite.name && timeline.samples.length
      ? timeline.samples[0]
      : null;

  return (
    <div className="space-y-6" data-testid="site-intelligence-view">
      <div className="bg-[#0D1626] border border-[#1C2B42] p-5 flex flex-wrap items-end justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 min-w-[260px]">
          <label className="block space-y-1 text-xs">
            <span className="text-[#8A9BB2]">Primary Site</span>
            <select
              value={selectedSite.name}
              onChange={(e) => {
                const s = MISSIONS.find((m) => m.name === e.target.value);
                if (s) onSelectSite(s);
              }}
              className="w-full px-3 py-2 bg-[#080F1C] border border-[#1C2B42] text-[#EEF3F9]"
            >
              {MISSIONS.map((m) => (
                <option key={m.id} value={m.name}>{m.name}</option>
              ))}
            </select>
          </label>

          <label className="block space-y-1 text-xs">
            <span className="text-[#8A9BB2]">Comparison Site</span>
            <select
              value={comparisonSite.name}
              onChange={(e) => {
                const s = MISSIONS.find((m) => m.name === e.target.value);
                if (s) onSelectComparison(s);
              }}
              className="w-full px-3 py-2 bg-[#080F1C] border border-[#1C2B42] text-[#EEF3F9]"
            >
              {MISSIONS.map((m) => (
                <option key={m.id} value={m.name}>{m.name}</option>
              ))}
            </select>
          </label>
        </div>

        <button
          type="button"
          onClick={onSwapSites}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#121F32] text-[#EEF3F9] border border-[#1C2B42] hover:border-[#2A3F5F]"
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
          <span>Swap Sites</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-7 bg-[#0D1626] border border-[#1C2B42] flex flex-col">
          <div className="px-5 py-3.5 border-b border-[#1C2B42] flex items-center justify-between gap-2 text-xs">
            <h2 className="text-sm font-semibold text-[#EEF3F9]">Great-Circle Comparison Arc</h2>
            <span className="font-mono tabular-nums text-[#E5B85C]">
              Surface separation: {distKm.toFixed(1)} km
            </span>
          </div>
          <MoonViewport
            mode="dashboard"
            missions={MISSIONS}
            selectedSite={selectedSite}
            comparisonSite={comparisonSite}
            layers={{ markers: true, grid: true, labels: true, polarRing: true, wireframe: false, orbiters: false }}
            showSatellite={false}
            reducedMotion={reducedMotion}
            onSelectSite={(s) => onSelectSite(s)}
            className="h-[380px] w-full"
          />
        </section>

        <section className="xl:col-span-5 bg-[#0D1626] border border-[#1C2B42] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#EEF3F9]">Side-by-Side Comparison</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#080F1C] border-b border-[#1C2B42] text-[#8A9BB2]">
                  <th className="py-2 px-3">Metric</th>
                  <th className="py-2 px-3">Primary</th>
                  <th className="py-2 px-3">Compare</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1C2B42]">
                <tr>
                  <td className="py-2.5 px-3 text-[#8A9BB2]">Status</td>
                  <td className="py-2.5 px-3"><StatusLabel status={selectedSite.status} compact /></td>
                  <td className="py-2.5 px-3"><StatusLabel status={comparisonSite.status} compact /></td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 text-[#8A9BB2]">Coordinates</td>
                  <td className="py-2.5 px-3 font-mono text-[#8BE8FF]">{formatCoord(selectedSite.lat, selectedSite.lon, 2)}</td>
                  <td className="py-2.5 px-3 font-mono text-[#8BE8FF]">{formatCoord(comparisonSite.lat, comparisonSite.lon, 2)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 text-[#8A9BB2]">Agency</td>
                  <td className="py-2.5 px-3 text-[#EEF3F9]">{selectedSite.agency}</td>
                  <td className="py-2.5 px-3 text-[#EEF3F9]">{comparisonSite.agency}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 text-[#8A9BB2]">Date</td>
                  <td className="py-2.5 px-3 font-mono text-[#C7D1DE]">{selectedSite.date}</td>
                  <td className="py-2.5 px-3 font-mono text-[#C7D1DE]">{comparisonSite.date}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 text-[#8A9BB2]">Local Elevation (DEM)</td>
                  <td className="py-2.5 px-3 font-mono text-[#E5B85C]">UNKNOWN</td>
                  <td className="py-2.5 px-3 font-mono text-[#E5B85C]">UNKNOWN</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 text-[#8A9BB2]">Local Slope (5 m/px)</td>
                  <td className="py-2.5 px-3 font-mono text-[#E5B85C]">UNKNOWN</td>
                  <td className="py-2.5 px-3 font-mono text-[#E5B85C]">UNKNOWN</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 text-[#8A9BB2]">Sun El (Horizons)</td>
                  <td className="py-2.5 px-3 font-mono text-[#EEF3F9]">
                    {sample ? `${sample.sunEl.toFixed(1)}°` : 'Not queried'}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[#8A9BB2]">Select to query</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-[#8A9BB2] leading-relaxed">
            Elevation and slope stay explicitly marked <span className="font-mono text-[#E5B85C]">UNKNOWN</span> until a
            verified local high-resolution DEM (&lt;= 5 m/px) is loaded.
          </p>
        </section>
      </div>

      <section className="bg-[#0D1626] border border-[#1C2B42] p-5 space-y-3">
        <h3 className="text-sm font-semibold text-[#EEF3F9]">
          Nearest Sites to {selectedSite.name}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {nearby.map(({ site, distanceKm }) => (
            <button
              key={site.id}
              type="button"
              onClick={() => onSelectComparison(site)}
              className="text-left p-3 bg-[#080F1C] border border-[#1C2B42] hover:border-[#2A3F5F] space-y-1"
            >
              <p className="font-medium text-[#EEF3F9] truncate">{site.name}</p>
              <p className="font-mono tabular-nums text-[#8BE8FF]">{distanceKm.toFixed(1)} km</p>
              <p className="text-[11px] text-[#8A9BB2] truncate">{site.status}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
