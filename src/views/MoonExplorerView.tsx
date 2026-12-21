import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Crosshair,
  Info,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import type { MissionSite, MoonLayerState, RealLunarOrbiter } from '../types/lunar';
import { ALL_STATUSES, MISSIONS, STATUS_META } from '../data/missions';
import { formatCoord, formatSignedCoord } from '../utils/lunarMath';
import { MoonViewport, type MoonViewportHandle } from '../components/three/MoonViewport';

interface MoonExplorerViewProps {
  selectedSite: MissionSite;
  comparisonSite: MissionSite;
  layers: MoonLayerState;
  reducedMotion: boolean;
  onChangeLayers: (next: MoonLayerState) => void;
  onSelectSite: (site: MissionSite, openDrawer?: boolean) => void;
}

export function MoonExplorerView({
  selectedSite,
  comparisonSite,
  layers,
  reducedMotion,
  onChangeLayers,
  onSelectSite,
}: MoonExplorerViewProps) {
  const moonRef = useRef<MoonViewportHandle | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [pickMode, setPickMode] = useState(true);
  const [pickedCoord, setPickedCoord] = useState<{ lat: number; lon: number } | null>(null);
  const [activeOrbiter, setActiveOrbiter] = useState<RealLunarOrbiter | null>(null);
  const [showCoordRef, setShowCoordRef] = useState(false);
  const [textureStatus, setTextureStatus] = useState('NASA LROC global mosaic · LOLA relief reference');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key.toLowerCase() === 'h') setDockOpen((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleLayer = (key: keyof MoonLayerState) => {
    const current = key === 'orbiters' ? (layers.orbiters ?? true) : Boolean(layers[key]);
    onChangeLayers({ ...layers, [key]: !current });
  };

  return (
    <div className="space-y-4" data-testid="moon-explorer-view">
      <div className="relative h-[calc(100vh-11rem)] min-h-[520px] w-full border border-[#1C2B42] bg-[#05070D]">
        <MoonViewport
          ref={moonRef}
          mode="explorer"
          missions={MISSIONS}
          selectedSite={selectedSite}
          comparisonSite={comparisonSite}
          layers={layers}
          showSatellite
          showOrbiterLabels={layers.orbiters ?? true}
          showEarthBackdrop
          activeOrbiterId={activeOrbiter?.id ?? null}
          reducedMotion={reducedMotion}
          surfacePickEnabled={pickMode}
          onSelectSite={(s) => onSelectSite(s, true)}
          onSelectOrbiter={(orb) => setActiveOrbiter(orb)}
          onPickSurface={(lat, lon) => setPickedCoord({ lat, lon })}
          onTextureStatus={setTextureStatus}
          className="w-full h-full"
        />

        <div className="pointer-events-none absolute top-3 left-3 z-10 bg-[#080F1C]/92 border border-[#1C2B42] px-3.5 py-2 space-y-0.5 max-w-xs">
          <p className="text-[11px] font-medium text-[#8A9BB2] truncate">{selectedSite.name}</p>
          <p className="text-xs font-mono tabular-nums text-[#EEF3F9]">
            {formatCoord(selectedSite.lat, selectedSite.lon)}
          </p>
          {pickedCoord && (
            <p className="text-[11px] font-mono tabular-nums text-[#00D9FF] pt-0.5">
              Picked: {formatSignedCoord(pickedCoord.lat, pickedCoord.lon, 3)}
            </p>
          )}
          {activeOrbiter && (
            <p className="text-[11px] font-mono text-[#E5B85C] pt-0.5 truncate">
              Orbiter: {activeOrbiter.shortName} · {activeOrbiter.altitudeLabel}
            </p>
          )}
        </div>

        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(1120px,calc(100%-1.5rem))] flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium bg-[#080F1C]/95 text-[#C7D1DE] hover:text-[#EEF3F9] border border-b-0 border-[#1C2B42]"
            aria-expanded={dockOpen}
          >
            {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span>{dockOpen ? 'Hide Controls (H)' : 'Show Controls (H)'}</span>
          </button>

          {dockOpen && (
            <div className="w-full bg-[#080F1C]/95 border border-[#1C2B42] px-3 py-2 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    ['nearside', 'Near Side'],
                    ['farside', 'Far Side'],
                    ['southpole', 'South Pole'],
                    ['northpole', 'North Pole'],
                    ['closeup', 'Focus Site'],
                  ] as const
                ).map(([preset, label]) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      if (preset === 'closeup') {
                        moonRef.current?.focusLatLon(selectedSite.lat, selectedSite.lon, 1.55);
                      } else {
                        moonRef.current?.setPreset(preset);
                      }
                    }}
                    className="px-2 py-1 text-[11px] font-medium bg-[#0D1626] text-[#C7D1DE] hover:text-[#EEF3F9] border border-[#1C2B42] hover:border-[#2A3F5F] whitespace-nowrap"
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    ['markers', 'Markers'],
                    ['orbiters', 'Satellites'],
                    ['grid', 'Grid'],
                    ['labels', 'Labels'],
                    ['polarRing', 'Polar'],
                    ['wireframe', 'Wireframe'],
                  ] as [keyof MoonLayerState, string][]
                ).map(([key, label]) => {
                  const isOn = key === 'orbiters' ? (layers.orbiters ?? true) : Boolean(layers[key]);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleLayer(key)}
                      aria-pressed={isOn}
                      className={`px-2 py-1 text-[11px] font-medium border whitespace-nowrap transition-colors ${
                        isOn
                          ? 'bg-[#00D9FF]/15 text-[#00D9FF] border-[#00D9FF]/60'
                          : 'bg-[#0D1626] text-[#8A9BB2] border-[#1C2B42] hover:text-[#EEF3F9]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setPickMode((v) => !v)}
                  aria-pressed={pickMode}
                  className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium border whitespace-nowrap ${
                    pickMode
                      ? 'bg-[#E5B85C]/15 text-[#E5B85C] border-[#E5B85C]/60'
                      : 'bg-[#0D1626] text-[#8A9BB2] border-[#1C2B42]'
                  }`}
                >
                  <Crosshair className="w-3 h-3" />
                  <span>Pick</span>
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moonRef.current?.zoomBy(0.78)}
                  aria-label="Zoom in"
                  className="p-1.5 bg-[#0D1626] text-[#C7D1DE] hover:text-[#EEF3F9] border border-[#1C2B42]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moonRef.current?.zoomBy(1.28)}
                  aria-label="Zoom out"
                  className="p-1.5 bg-[#0D1626] text-[#C7D1DE] hover:text-[#EEF3F9] border border-[#1C2B42]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moonRef.current?.resetCamera()}
                  aria-label="Reset camera"
                  className="p-1.5 bg-[#0D1626] text-[#C7D1DE] hover:text-[#EEF3F9] border border-[#1C2B42]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowCoordRef((v) => !v)}
                  aria-label="Toggle coordinate convention info"
                  aria-expanded={showCoordRef}
                  className={`p-1.5 border ${
                    showCoordRef
                      ? 'bg-[#00D9FF]/15 text-[#00D9FF] border-[#00D9FF]/60'
                      : 'bg-[#0D1626] text-[#C7D1DE] border-[#1C2B42]'
                  }`}
                >
                  <Info className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 bg-[#0D1626] border border-[#1C2B42] text-xs">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          {ALL_STATUSES.map((st) => (
            <span key={st} className="inline-flex items-center gap-1.5 text-[#C7D1DE]">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: STATUS_META[st].color }}
                aria-hidden="true"
              />
              <span>{st}</span>
            </span>
          ))}
        </div>
        <span className="text-[#8A9BB2]">{textureStatus}</span>
      </div>

      {showCoordRef && (
        <section className="bg-[#0D1626] border border-[#1C2B42] p-5 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-[#EEF3F9]">Coordinate Reference System</h3>
            <p className="text-[#C7D1DE] leading-relaxed">
              Selenographic Mean Earth / Polar Axis (ME) geodetic latitude (-90° to +90°) and signed
              east-positive longitude (-180° to +180°), matching JPL Horizons{' '}
              <span className="font-mono text-[#8BE8FF]">coord@301</span>.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-[#EEF3F9]">3D Sphere Conversion</h3>
            <p className="font-mono text-[#8BE8FF] leading-relaxed">
              x = r · cos(lat) · cos(lon)<br />
              y = r · sin(lat)<br />
              z = -r · cos(lat) · sin(lon)
            </p>
            <p className="text-[#8A9BB2]">
              Prime meridian (0° lon) faces +X; +90° E maps to -Z.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-[#EEF3F9]">Elevation &amp; Orbit Caveats</h3>
            <p className="text-[#C7D1DE] leading-relaxed">
              Bundled 8-bit LOLA relief is visual context only (not precision landing slope). Real
              lunar orbiter tracks are nominal illustrative paths — not live DSN telemetry.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
