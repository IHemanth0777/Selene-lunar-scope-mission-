import { useRef, useState } from 'react';
import { Camera, Layers, Pause, Play, RotateCcw, Tag } from 'lucide-react';
import { SATELLITE_COMPONENTS, SATELLITE_INFO } from '../data/datasets';
import { REAL_LUNAR_ORBITERS } from '../data/orbiters';
import {
  SatelliteViewport,
  type SatelliteViewMode,
  type SatelliteViewportHandle,
} from '../components/three/SatelliteViewport';

interface SatelliteExplorerViewProps {
  initialMode?: SatelliteViewMode;
  reducedMotion: boolean;
}

export function SatelliteExplorerView({
  initialMode = 'orbit',
  reducedMotion,
}: SatelliteExplorerViewProps) {
  const viewportRef = useRef<SatelliteViewportHandle | null>(null);
  const [viewMode, setViewMode] = useState<SatelliteViewMode>(initialMode);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [cameraFollow, setCameraFollow] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [inclinationDeg, setInclinationDeg] = useState(89);
  const [selectedId, setSelectedId] = useState<string | null>('hga_dish');

  const selectedComponent =
    SATELLITE_COMPONENTS.find((c) => c.id === selectedId) || SATELLITE_COMPONENTS[0];

  return (
    <div className="space-y-5" data-testid="satellite-explorer-view">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#0D1626] border border-[#1C2B42] px-5 py-3.5">
        <div className="flex items-center gap-1 p-1 bg-[#080F1C] border border-[#1C2B42]" role="tablist" aria-label="Satellite explorer mode">
          {(
            [
              ['orbit', 'Orbital Demonstration'],
              ['inspect', 'Component Inspector'],
              ['observe', 'Observation Swath'],
            ] as [SatelliteViewMode, string][]
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              role="tab"
              aria-selected={viewMode === mode}
              onClick={() => {
                setViewMode(mode);
                if (mode === 'inspect') setPlaying(false);
                else setPlaying(true);
              }}
              className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                viewMode === mode
                  ? 'bg-[#00D9FF] text-[#05070D]'
                  : 'text-[#C7D1DE] hover:text-[#EEF3F9]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <p className="text-xs text-[#E5B85C] font-medium">{SATELLITE_INFO.statusLabel}</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 flex flex-col border border-[#1C2B42] bg-[#05070D]">
          <div className="relative h-[460px] lg:h-[520px] w-full">
            <SatelliteViewport
              ref={viewportRef}
              viewMode={viewMode}
              selectedComponentId={selectedId}
              playing={playing}
              speed={speed}
              cameraFollow={cameraFollow}
              exploded={exploded}
              showLabels={showLabels}
              reducedMotion={reducedMotion}
              inclinationDeg={inclinationDeg}
              onSelectComponent={setSelectedId}
              onClickSatelliteInOrbit={() => {
                setViewMode('inspect');
                setPlaying(false);
              }}
              className="w-full h-full"
            />
          </div>

          <div className="bg-[#0D1626] border-t border-[#1C2B42] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            {viewMode === 'inspect' ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setExploded((v) => !v)}
                  aria-pressed={exploded}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 border ${
                    exploded
                      ? 'bg-[#00D9FF]/15 text-[#00D9FF] border-[#00D9FF]/60'
                      : 'bg-[#080F1C] text-[#C7D1DE] border-[#1C2B42]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>{exploded ? 'Assemble Model' : 'Exploded View'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowLabels((v) => !v)}
                  aria-pressed={showLabels}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 border ${
                    showLabels
                      ? 'bg-[#00D9FF]/15 text-[#00D9FF] border-[#00D9FF]/60'
                      : 'bg-[#080F1C] text-[#C7D1DE] border-[#1C2B42]'
                  }`}
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>Labels</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('orbit');
                    setPlaying(true);
                  }}
                  className="px-3 py-1.5 bg-[#121F32] text-[#EEF3F9] border border-[#1C2B42]"
                >
                  Return to Orbit
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#00D9FF] text-[#05070D] font-semibold"
                >
                  {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{playing ? 'Pause' : 'Play'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => viewportRef.current?.restartOrbit()}
                  className="px-3 py-1.5 bg-[#080F1C] text-[#C7D1DE] border border-[#1C2B42]"
                >
                  Restart
                </button>
                <label className="inline-flex items-center gap-1.5 text-[#8A9BB2] pl-1">
                  <span>Speed</span>
                  <select
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    className="px-2 py-1 bg-[#080F1C] border border-[#1C2B42] text-[#EEF3F9] font-mono"
                  >
                    <option value={0.5}>0.5×</option>
                    <option value={1}>1×</option>
                    <option value={2}>2×</option>
                    <option value={3}>3×</option>
                  </select>
                </label>
                <label className="inline-flex items-center gap-1.5 text-[#8A9BB2]">
                  <span>Inc</span>
                  <input
                    type="range"
                    min={5}
                    max={95}
                    value={inclinationDeg}
                    onChange={(e) => setInclinationDeg(Number(e.target.value))}
                    className="lunar-range w-20"
                  />
                  <span className="font-mono text-[#EEF3F9] w-8">{inclinationDeg}°</span>
                </label>
                <button
                  type="button"
                  onClick={() => setCameraFollow((v) => !v)}
                  aria-pressed={cameraFollow}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 border ${
                    cameraFollow
                      ? 'bg-[#E5B85C]/15 text-[#E5B85C] border-[#E5B85C]/60'
                      : 'bg-[#080F1C] text-[#C7D1DE] border-[#1C2B42]'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Follow</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => viewportRef.current?.resetCamera()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#080F1C] text-[#C7D1DE] border border-[#1C2B42]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Camera</span>
            </button>
          </div>
        </div>

        {/* Component / Spacecraft Reference Panel */}
        <aside className="xl:col-span-4 bg-[#0D1626] border border-[#1C2B42] p-5 flex flex-col gap-4">
          <div className="space-y-1 border-b border-[#1C2B42] pb-3">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#00D9FF]">
              {selectedComponent.subsystem}
            </p>
            <h2 className="text-base font-semibold text-[#EEF3F9]">{selectedComponent.name}</h2>
          </div>

          <div className="space-y-3 text-xs leading-relaxed">
            <div>
              <p className="text-[#8A9BB2] font-medium">Function</p>
              <p className="text-[#C7D1DE] mt-0.5">{selectedComponent.function}</p>
            </div>
            <div>
              <p className="text-[#8A9BB2] font-medium">Scientific Purpose</p>
              <p className="text-[#C7D1DE] mt-0.5">{selectedComponent.purpose}</p>
            </div>
            <div>
              <p className="text-[#8A9BB2] font-medium">Operating Principle</p>
              <p className="text-[#C7D1DE] mt-0.5">{selectedComponent.principle}</p>
            </div>
            <div>
              <p className="text-[#8A9BB2] font-medium">System Relationship</p>
              <p className="text-[#C7D1DE] mt-0.5">{selectedComponent.relationship}</p>
            </div>
          </div>

          <div className="pt-3 border-t border-[#1C2B42] space-y-2 mt-auto">
            <p className="text-[11px] uppercase tracking-wider text-[#8A9BB2]">
              All 11 Spacecraft Subsystems
            </p>
            <div className="grid grid-cols-1 gap-1 max-h-48 overflow-y-auto pr-1">
              {SATELLITE_COMPONENTS.map((comp) => (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(comp.id);
                    if (viewMode !== 'inspect') setViewMode('inspect');
                  }}
                  className={`text-left px-2.5 py-1.5 text-xs border transition-colors ${
                    selectedComponent.id === comp.id
                      ? 'bg-[#00D9FF]/15 text-[#00D9FF] border-[#00D9FF]/60'
                      : 'bg-[#080F1C] text-[#C7D1DE] border-[#1C2B42] hover:text-[#EEF3F9]'
                  }`}
                >
                  {comp.name}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Real-Life Orbiters Comparison Strip */}
      <section className="bg-[#0D1626] border border-[#1C2B42] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#EEF3F9]">
            Real-Life Lunar Orbiter Reference Constellation ({REAL_LUNAR_ORBITERS.length} Active / Extended)
          </h2>
          <span className="text-[11px] text-[#8A9BB2]">Nominal published parameters — not live telemetry</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {REAL_LUNAR_ORBITERS.map((orb) => (
            <div key={orb.id} className="bg-[#080F1C] border border-[#1C2B42] p-3.5 space-y-1">
              <p className="font-semibold text-[#EEF3F9] flex items-center gap-2">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: orb.color }} />
                <span>{orb.name}</span>
              </p>
              <p className="text-[11px] text-[#8A9BB2]">{orb.agency} · {orb.status} · {orb.launchDate}</p>
              <p className="font-mono text-[11px] text-[#8BE8FF]">
                {orb.altitudeLabel} · {orb.inclinationDeg}° inc
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
