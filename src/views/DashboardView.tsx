import { useMemo } from 'react';
import { ArrowRight, RefreshCw, Satellite } from 'lucide-react';
import type {
  MissionSite,
  MissionStats,
  NasaProbeResult,
  TimelineState,
  WorkspaceId,
} from '../types/lunar';
import { ALL_STATUSES, MISSIONS, STATUS_META } from '../data/missions';
import { REAL_LUNAR_ORBITERS } from '../data/orbiters';
import { formatCoord } from '../utils/lunarMath';
import { MoonViewport } from '../components/three/MoonViewport';
import { PlotlyChart } from '../components/ui/PlotlyChart';
import { StatusLabel } from '../components/ui/StatusLabel';

interface DashboardViewProps {
  stats: MissionStats;
  selectedSite: MissionSite;
  comparisonSite: MissionSite;
  recentSites: MissionSite[];
  analysisDate: string;
  timeline: TimelineState;
  nasaProbes: Record<string, NasaProbeResult>;
  reducedMotion: boolean;
  onSelectSite: (site: MissionSite, openDrawer?: boolean) => void;
  onNavigate: (view: WorkspaceId) => void;
  onFetchEphemeris: () => void;
}

export function DashboardView({
  stats,
  selectedSite,
  comparisonSite,
  recentSites,
  analysisDate,
  timeline,
  nasaProbes,
  reducedMotion,
  onSelectSite,
  onNavigate,
  onFetchEphemeris,
}: DashboardViewProps) {
  const decadeData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of MISSIONS) {
      const bucket = m.year ? `${Math.floor(m.year / 10) * 10}s` : 'Planned';
      counts.set(bucket, (counts.get(bucket) || 0) + 1);
    }
    const labels = ['1960s', '1970s', '2010s', '2020s', 'Planned'];
    return [
      {
        type: 'bar' as const,
        x: labels,
        y: labels.map((l) => counts.get(l) || 0),
        marker: { color: '#00D9FF' },
      },
    ];
  }, []);

  const categoryData = useMemo(() => {
    return [
      {
        type: 'pie' as const,
        hole: 0.56,
        labels: ALL_STATUSES,
        values: ALL_STATUSES.map((st) => MISSIONS.filter((m) => m.status === st).length),
        marker: { colors: ALL_STATUSES.map((st) => STATUS_META[st].color) },
        textinfo: 'percent' as const,
        textfont: { color: '#EEF3F9', size: 11 },
      },
    ];
  }, []);

  const probeValues = Object.values(nasaProbes);
  const nasaOk = probeValues.filter((p) => p.ok).length;

  return (
    <div className="space-y-6" data-testid="dashboard-view">
      {/* KPI strip dynamically computed from 47 missions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-px bg-[#1C2B42] border border-[#1C2B42]">
        {[
          { label: 'Total records', value: stats.total, tone: 'text-[#EEF3F9]' },
          { label: 'Soft landings', value: stats.softLanding, tone: 'text-emerald-400' },
          { label: 'Crewed landings', value: stats.crewedLanding, tone: 'text-[#00D9FF]' },
          { label: 'Rover positions', value: stats.roverPosition, tone: 'text-blue-400' },
          { label: 'Hard landings', value: stats.hardLanding, tone: 'text-[#E5B85C]' },
          { label: 'Crash / impact', value: stats.crashImpact, tone: 'text-red-400' },
          { label: 'Planned targets', value: stats.plannedTarget, tone: 'text-purple-400' },
        ].map((k) => (
          <div key={k.label} className="bg-[#0D1626] p-4">
            <p className={`font-mono tabular-nums text-2xl font-semibold ${k.tone}`}>{k.value}</p>
            <p className="text-[11px] text-[#8A9BB2] mt-1">{k.label}</p>
          </div>
        ))}
      </div>

      {/* Main split: Live 3D Globe with active satellites + Active Target & JPL Status */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-7 bg-[#0D1626] border border-[#1C2B42] flex flex-col">
          <div className="px-5 py-3.5 border-b border-[#1C2B42] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#EEF3F9]">
                Live Lunar Globe &amp; Active Orbiters ({REAL_LUNAR_ORBITERS.length})
              </h2>
              <p className="text-xs text-[#8A9BB2]">
                Gold arc links {selectedSite.name} to {comparisonSite.name}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('moon')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#00D9FF] hover:text-[#8BE8FF]"
            >
              <span>Full Explorer</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <MoonViewport
            mode="dashboard"
            missions={MISSIONS}
            selectedSite={selectedSite}
            comparisonSite={comparisonSite}
            layers={{ markers: true, grid: true, labels: false, polarRing: true, wireframe: false, orbiters: true }}
            showSatellite
            reducedMotion={reducedMotion}
            onSelectSite={(s) => onSelectSite(s, true)}
            className="h-[380px] w-full"
          />
        </section>

        <section className="xl:col-span-5 flex flex-col gap-5">
          <div className="bg-[#0D1626] border border-[#1C2B42] p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#8A9BB2]">Active Target Site</p>
                <h2 className="text-lg font-semibold text-[#EEF3F9] mt-0.5">{selectedSite.name}</h2>
              </div>
              <StatusLabel status={selectedSite.status} compact />
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-[#1C2B42]">
              <div>
                <dt className="text-[#8A9BB2]">Reference Coords (ME)</dt>
                <dd className="font-mono tabular-nums text-[#8BE8FF] mt-0.5">
                  {formatCoord(selectedSite.lat, selectedSite.lon)}
                </dd>
              </div>
              <div>
                <dt className="text-[#8A9BB2]">Analysis Date (UTC)</dt>
                <dd className="font-mono tabular-nums text-[#EEF3F9] mt-0.5">{analysisDate}</dd>
              </div>
              <div>
                <dt className="text-[#8A9BB2]">NASA Data Checks</dt>
                <dd className="font-mono tabular-nums text-[#EEF3F9] mt-0.5">
                  {probeValues.length ? `${nasaOk}/${probeValues.length} reachable` : 'Not probed'}
                </dd>
              </div>
              <div>
                <dt className="text-[#8A9BB2]">JPL Horizons Status</dt>
                <dd className="font-mono text-[#EEF3F9] mt-0.5 capitalize">{timeline.status}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={onFetchEphemeris}
                disabled={timeline.status === 'loading'}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#00D9FF] text-[#05070D] hover:bg-[#38E2FF] disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${timeline.status === 'loading' ? 'animate-spin' : ''}`} />
                <span>{timeline.status === 'loading' ? 'Querying JPL…' : 'Fetch JPL Ephemeris'}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('satellite')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#121F32] text-[#EEF3F9] border border-[#1C2B42]"
              >
                <Satellite className="w-3.5 h-3.5" />
                <span>Satellite Explorer</span>
              </button>
            </div>
          </div>

          <div className="bg-[#0D1626] border border-[#1C2B42] p-5 space-y-3 flex-1">
            <h3 className="text-sm font-semibold text-[#EEF3F9]">Recent Site Selections</h3>
            <div className="divide-y divide-[#1C2B42]">
              {recentSites.slice(0, 4).map((site) => (
                <button
                  key={site.id}
                  type="button"
                  onClick={() => onSelectSite(site, true)}
                  className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#121F32]/70 px-1"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#EEF3F9] truncate">{site.name}</p>
                    <p className="text-[11px] text-[#8A9BB2]">{site.region}</p>
                  </div>
                  <span className="font-mono tabular-nums text-[11px] text-[#8BE8FF] whitespace-nowrap">
                    {formatCoord(site.lat, site.lon, 2)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-[#0D1626] border border-[#1C2B42] p-5 space-y-2">
          <h3 className="text-sm font-semibold text-[#EEF3F9]">Documented Records by Era</h3>
          <PlotlyChart
            ariaLabel="Bar chart of lunar mission records grouped by decade"
            data={decadeData}
            height={260}
            layout={{ yaxis: { title: { text: 'Records', font: { size: 11 } } }, margin: { t: 18, r: 16, b: 36, l: 48 } }}
          />
        </section>
        <section className="bg-[#0D1626] border border-[#1C2B42] p-5 space-y-2">
          <h3 className="text-sm font-semibold text-[#EEF3F9]">Catalogue Breakdown by Classification</h3>
          <PlotlyChart
            ariaLabel="Donut chart showing mission classifications across all 47 records"
            data={categoryData}
            height={260}
            layout={{ margin: { t: 16, r: 16, b: 16, l: 16 }, legend: { orientation: 'v', x: 1.0, y: 0.5 } }}
          />
        </section>
      </div>
    </div>
  );
}
