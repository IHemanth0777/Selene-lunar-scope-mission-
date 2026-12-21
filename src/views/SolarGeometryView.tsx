import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { MissionSite, TimelineState } from '../types/lunar';
import { MISSIONS } from '../data/missions';
import { formatCoord } from '../utils/lunarMath';
import { MoonViewport } from '../components/three/MoonViewport';

interface SolarGeometryViewProps {
  selectedSite: MissionSite;
  analysisDate: string;
  timeline: TimelineState;
  activeSampleIndex: number;
  reducedMotion: boolean;
  onChangeDate: (date: string) => void;
  onFetchEphemeris: () => void;
  onChangeSampleIndex: (idx: number) => void;
}

export function SolarGeometryView({
  selectedSite,
  analysisDate,
  timeline,
  activeSampleIndex,
  reducedMotion,
  onChangeDate,
  onFetchEphemeris,
  onChangeSampleIndex,
}: SolarGeometryViewProps) {
  const [simPhaseDeg, setSimPhaseDeg] = useState(65);

  const hasData =
    timeline.status === 'success' &&
    timeline.siteName === selectedSite.name &&
    timeline.samples.length > 0;
  const safeIdx = hasData ? Math.min(activeSampleIndex, timeline.samples.length - 1) : 0;
  const sample = hasData ? timeline.samples[safeIdx] : null;

  const projectSky = (azDeg: number, elDeg: number) => {
    const r = ((90 - Math.max(-20, Math.min(90, elDeg))) / 110) * 100;
    const rad = ((azDeg - 90) * Math.PI) / 180;
    return { x: 120 + r * Math.cos(rad), y: 120 + r * Math.sin(rad) };
  };

  const sunPt = sample ? projectSky(sample.sunAz, sample.sunEl) : null;
  const earthPt = sample ? projectSky(sample.earthAz, sample.earthEl) : null;

  return (
    <div className="space-y-6" data-testid="solar-geometry-view">
      <div className="bg-[#0D1626] border border-[#1C2B42] p-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-[#EEF3F9]">Solar &amp; Earth Geometry</h2>
          <p className="text-xs text-[#8A9BB2] mt-0.5">
            {selectedSite.name} ·{' '}
            <span className="font-mono text-[#8BE8FF]">{formatCoord(selectedSite.lat, selectedSite.lon)}</span>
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
            <span>{timeline.status === 'loading' ? 'Querying JPL…' : 'Query JPL Horizons'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Live Ideal-Horizon Sky Dome */}
        <section className="xl:col-span-5 bg-[#0D1626] border border-[#1C2B42] p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-[#EEF3F9]">Ideal-Horizon Sky Dome (JPL DE441)</h3>
            <p className="text-[11px] text-[#8A9BB2]">Smooth lunar sphere horizon — terrain ridge masking excluded.</p>
          </div>
          <div className="flex justify-center">
            <svg viewBox="0 0 240 240" className="w-64 h-64" role="img" aria-label="Lunar sky dome showing apparent Sun and Earth positions">
              <circle cx="120" cy="120" r="100" fill="#080F1C" stroke="#1C2B42" strokeWidth="1" />
              <circle cx="120" cy="120" r="81.8" fill="none" stroke="#00D9FF" strokeDasharray="3 3" strokeOpacity="0.65" />
              <circle cx="120" cy="120" r="45" fill="none" stroke="#1C2B42" strokeWidth="0.8" />
              <line x1="20" y1="120" x2="220" y2="120" stroke="#1C2B42" strokeWidth="0.8" />
              <line x1="120" y1="20" x2="120" y2="220" stroke="#1C2B42" strokeWidth="0.8" />
              <text x="120" y="14" textAnchor="middle" fill="#8A9BB2" fontSize="10">N</text>
              <text x="120" y="234" textAnchor="middle" fill="#8A9BB2" fontSize="10">S</text>
              <text x="230" y="124" textAnchor="middle" fill="#8A9BB2" fontSize="10">E</text>
              <text x="10" y="124" textAnchor="middle" fill="#8A9BB2" fontSize="10">W</text>
              {sunPt && (
                <g>
                  <circle cx={sunPt.x} cy={sunPt.y} r="7" fill="#E5B85C" />
                  <text x={sunPt.x + 10} y={sunPt.y + 3} fill="#E5B85C" fontSize="10">Sun</text>
                </g>
              )}
              {earthPt && (
                <g>
                  <circle cx={earthPt.x} cy={earthPt.y} r="6.5" fill="#00D9FF" />
                  <text x={earthPt.x + 10} y={earthPt.y + 3} fill="#00D9FF" fontSize="10">Earth</text>
                </g>
              )}
            </svg>
          </div>

          {hasData ? (
            <div className="space-y-2 text-xs">
              <input
                type="range"
                min={0}
                max={timeline.samples.length - 1}
                value={safeIdx}
                onChange={(e) => onChangeSampleIndex(Number(e.target.value))}
                aria-label="Select ephemeris UTC sample"
                className="lunar-range w-full"
              />
              <div className="flex justify-between font-mono text-[11px] text-[#C7D1DE]">
                <span>{sample?.timeIso.slice(11, 16)} UTC</span>
                <span>Sun {sample?.sunEl.toFixed(1)}° · Earth {sample?.earthEl.toFixed(1)}°</span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#8A9BB2] text-center">
              {timeline.status === 'error' ? timeline.error : 'Click “Query JPL Horizons” to plot live Sun & Earth positions.'}
            </p>
          )}
        </section>

        {/* Educational Solar Illumination Simulator */}
        <section className="xl:col-span-7 bg-[#0D1626] border border-[#1C2B42] flex flex-col">
          <div className="px-5 py-3.5 border-b border-[#1C2B42] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#EEF3F9]">Educational Solar Illumination Simulator</h3>
              <p className="text-[11px] text-[#8A9BB2]">Illustrative solar phase angle — separate from live JPL ephemeris.</p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[#C7D1DE]">
              <span>Phase</span>
              <input
                type="range"
                min={-170}
                max={170}
                value={simPhaseDeg}
                onChange={(e) => setSimPhaseDeg(Number(e.target.value))}
                className="lunar-range w-28"
              />
              <span className="font-mono w-10 text-right">{simPhaseDeg}°</span>
            </label>
          </div>
          <MoonViewport
            mode="illumination"
            missions={MISSIONS}
            selectedSite={selectedSite}
            sunPhaseAngleDeg={simPhaseDeg}
            layers={{ markers: true, grid: true, labels: false, polarRing: true, wireframe: false, orbiters: false }}
            showSatellite={false}
            reducedMotion={reducedMotion}
            className="h-[360px] w-full"
          />
        </section>
      </div>
    </div>
  );
}
