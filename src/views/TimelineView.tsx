import { useEffect, useMemo, useState } from 'react';
import { Download, Pause, Play, RefreshCw } from 'lucide-react';
import type { MissionSite, TimelineState } from '../types/lunar';
import { buildEphemerisCsv, formatCoord, triggerCsvDownload } from '../utils/lunarMath';
import { PlotlyChart } from '../components/ui/PlotlyChart';

interface TimelineViewProps {
  selectedSite: MissionSite;
  analysisDate: string;
  timeline: TimelineState;
  activeSampleIndex: number;
  onChangeDate: (date: string) => void;
  onFetchEphemeris: () => void;
  onChangeSampleIndex: (idx: number) => void;
}

export function TimelineView({
  selectedSite,
  analysisDate,
  timeline,
  activeSampleIndex,
  onChangeDate,
  onFetchEphemeris,
  onChangeSampleIndex,
}: TimelineViewProps) {
  const [playing, setPlaying] = useState(false);

  const hasData =
    timeline.status === 'success' &&
    timeline.siteName === selectedSite.name &&
    timeline.samples.length > 0;

  const safeIdx = hasData ? Math.min(activeSampleIndex, timeline.samples.length - 1) : 0;
  const current = hasData ? timeline.samples[safeIdx] : null;

  useEffect(() => {
    if (!playing || !hasData) return;
    const id = window.setInterval(() => {
      onChangeSampleIndex((safeIdx + 1) % timeline.samples.length);
    }, 900);
    return () => window.clearInterval(id);
  }, [playing, hasData, safeIdx, timeline.samples.length, onChangeSampleIndex]);

  const timeLabels = useMemo(() => {
    if (!hasData) return { xs: [] as string[], full: [] as string[] };
    const xs = timeline.samples.map((s, idx) => {
      const hhmm = s.timeIso.slice(11, 16);
      return idx > 0 && hhmm === '00:00' ? '24:00' : hhmm;
    });
    const full = timeline.samples.map((s) => s.timeIso.replace('T', ' ').slice(0, 16) + ' UTC');
    return { xs, full };
  }, [hasData, timeline.samples]);

  const elevationTraces = useMemo(() => {
    if (!hasData) return [];
    return [
      {
        type: 'scatter' as const,
        mode: 'lines+markers' as const,
        name: 'Sun elevation (°)',
        x: timeLabels.xs,
        y: timeline.samples.map((s) => s.sunEl),
        customdata: timeLabels.full,
        hovertemplate: '%{customdata}<br>Sun: %{y:.2f}°<extra></extra>',
        line: { color: '#E5B85C', width: 2 },
        marker: { size: 5 },
      },
      {
        type: 'scatter' as const,
        mode: 'lines+markers' as const,
        name: 'Earth elevation (°)',
        x: timeLabels.xs,
        y: timeline.samples.map((s) => s.earthEl),
        customdata: timeLabels.full,
        hovertemplate: '%{customdata}<br>Earth: %{y:.2f}°<extra></extra>',
        line: { color: '#00D9FF', width: 2 },
        marker: { size: 5 },
      },
    ];
  }, [hasData, timeLabels, timeline.samples]);

  const azimuthTraces = useMemo(() => {
    if (!hasData) return [];
    return [
      {
        type: 'scatter' as const,
        mode: 'lines+markers' as const,
        name: 'Sun azimuth (°)',
        x: timeLabels.xs,
        y: timeline.samples.map((s) => s.sunAz),
        customdata: timeLabels.full,
        hovertemplate: '%{customdata}<br>Sun: %{y:.1f}°<extra></extra>',
        line: { color: '#E5B85C', width: 2, dash: 'dot' as const },
        marker: { size: 4 },
      },
      {
        type: 'scatter' as const,
        mode: 'lines+markers' as const,
        name: 'Earth azimuth (°)',
        x: timeLabels.xs,
        y: timeline.samples.map((s) => s.earthAz),
        customdata: timeLabels.full,
        hovertemplate: '%{customdata}<br>Earth: %{y:.1f}°<extra></extra>',
        line: { color: '#248BFF', width: 2 },
        marker: { size: 4 },
      },
    ];
  }, [hasData, timeLabels, timeline.samples]);

  return (
    <div className="space-y-6" data-testid="timeline-view">
      <section className="bg-[#0D1626] border border-[#1C2B42] p-5 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[#EEF3F9]">Mission-Day Geometry Timeline</h2>
            <p className="text-xs text-[#8A9BB2] mt-0.5">
              {selectedSite.name} ·{' '}
              <span className="font-mono tabular-nums text-[#8BE8FF]">
                {formatCoord(selectedSite.lat, selectedSite.lon)}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-2 text-xs text-[#8A9BB2]">
              <span>Date (UTC)</span>
              <input
                type="date"
                value={analysisDate}
                onChange={(e) => onChangeDate(e.target.value)}
                className="px-2.5 py-1.5 bg-[#080F1C] border border-[#1C2B42] text-xs font-mono text-[#EEF3F9]"
              />
            </label>
            <button
              type="button"
              onClick={onFetchEphemeris}
              disabled={timeline.status === 'loading'}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#00D9FF] text-[#05070D] hover:bg-[#38E2FF] disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${timeline.status === 'loading' ? 'animate-spin' : ''}`} />
              <span>{timeline.status === 'loading' ? 'Loading…' : 'Load timeline data'}</span>
            </button>
            <button
              type="button"
              disabled={!hasData}
              onClick={() => {
                if (!hasData) return;
                const slug = selectedSite.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                triggerCsvDownload(
                  `ephemeris-${slug}-${analysisDate}.csv`,
                  buildEphemerisCsv(selectedSite.name, selectedSite.lat, selectedSite.lon, timeline.samples),
                );
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#121F32] text-[#EEF3F9] border border-[#1C2B42] disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download CSV</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[#1C2B42]">
          <button
            type="button"
            disabled={!hasData}
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause timeline playback' : 'Play timeline'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#080F1C] text-[#EEF3F9] border border-[#1C2B42] disabled:opacity-40"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? 'Pause' : 'Play'}</span>
          </button>
          <input
            type="range"
            aria-label="UTC time sample slider"
            min={0}
            max={hasData ? timeline.samples.length - 1 : 0}
            value={safeIdx}
            disabled={!hasData}
            onChange={(e) => onChangeSampleIndex(Number(e.target.value))}
            className="lunar-range flex-1 min-w-[180px] disabled:opacity-40"
          />
          <span className="font-mono tabular-nums text-xs text-[#EEF3F9] min-w-[140px] text-right">
            {current ? current.timeIso.replace('T', ' ').slice(0, 16) + ' UTC' : 'No data loaded'}
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#1C2B42] border border-[#1C2B42]">
          <div className="bg-[#080F1C] p-4">
            <p className="text-xs text-[#8A9BB2]">Sun elevation</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#E5B85C] mt-1">
              {current ? `${current.sunEl.toFixed(2)}°` : '—'}
            </p>
            <p className="text-[11px] text-[#8A9BB2] mt-0.5">
              {current ? (current.sunEl >= 0 ? 'Above ideal horizon' : 'Below ideal horizon') : 'Awaiting API'}
            </p>
          </div>
          <div className="bg-[#080F1C] p-4">
            <p className="text-xs text-[#8A9BB2]">Earth elevation</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#00D9FF] mt-1">
              {current ? `${current.earthEl.toFixed(2)}°` : '—'}
            </p>
            <p className="text-[11px] text-[#8A9BB2] mt-0.5">
              {current ? (current.earthEl >= 0 ? 'Above ideal horizon' : 'Below ideal horizon') : 'Awaiting API'}
            </p>
          </div>
          <div className="bg-[#080F1C] p-4">
            <p className="text-xs text-[#8A9BB2]">Sun / Earth azimuth</p>
            <p className="font-mono tabular-nums text-lg font-semibold text-[#EEF3F9] mt-1.5">
              {current ? `${current.sunAz.toFixed(1)}° / ${current.earthAz.toFixed(1)}°` : '—'}
            </p>
            <p className="text-[11px] text-[#8A9BB2] mt-0.5">Degrees clockwise from N</p>
          </div>
          <div className="bg-[#080F1C] p-4">
            <p className="text-xs text-[#8A9BB2]">UTC samples</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#EEF3F9] mt-1">
              {hasData ? timeline.samples.length : 0}
            </p>
            <p className="text-[11px] text-[#8A9BB2] mt-0.5">2-hour step · JPL DE441</p>
          </div>
        </div>
      </section>

      {timeline.status === 'error' && (
        <div className="bg-[#0D1626] border border-red-500/50 px-5 py-3.5 text-xs text-red-300" role="alert">
          {timeline.error}
        </div>
      )}

      {!hasData ? (
        <div className="bg-[#0D1626] border border-[#1C2B42] p-12 text-center space-y-2">
          <p className="text-sm font-medium text-[#EEF3F9]">
            {timeline.status === 'loading'
              ? `Requesting apparent Sun and Earth ephemeris for ${selectedSite.name}…`
              : 'Press “Load timeline data” to plot actual JPL Horizons samples.'}
          </p>
          <p className="text-xs text-[#8A9BB2]">
            Charts display verified API responses only — no fabricated placeholder curves.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-[#0D1626] border border-[#1C2B42] p-5 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#EEF3F9]">Apparent Elevation (°)</h3>
              <span className="text-[11px] text-[#8A9BB2]">Source: JPL Horizons</span>
            </div>
            <PlotlyChart
              ariaLabel="Line chart of apparent Sun and Earth elevation over UTC time"
              height={300}
              data={elevationTraces}
              layout={{
                margin: { t: 32, r: 24, b: 54, l: 54 },
                yaxis: { title: { text: 'Elevation (°)', font: { size: 11 } }, zeroline: true, zerolinewidth: 1.5, zerolinecolor: '#E5B85C' },
                xaxis: { type: 'category', tickangle: 0, nticks: 7, title: { text: 'UTC Time (HH:MM)', font: { size: 11 }, standoff: 12 } },
              }}
            />
          </section>

          <section className="bg-[#0D1626] border border-[#1C2B42] p-5 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#EEF3F9]">Apparent Azimuth (°)</h3>
              <span className="text-[11px] text-[#8A9BB2]">Source: JPL Horizons</span>
            </div>
            <PlotlyChart
              ariaLabel="Line chart of apparent Sun and Earth azimuth over UTC time"
              height={300}
              data={azimuthTraces}
              layout={{
                margin: { t: 32, r: 24, b: 54, l: 54 },
                yaxis: { title: { text: 'Azimuth (°)', font: { size: 11 } }, range: [0, 360] },
                xaxis: { type: 'category', tickangle: 0, nticks: 7, title: { text: 'UTC Time (HH:MM)', font: { size: 11 }, standoff: 12 } },
              }}
            />
          </section>
        </div>
      )}
    </div>
  );
}
