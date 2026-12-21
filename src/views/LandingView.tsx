import { useRef, useState } from 'react';
import {
  ArrowRight,
  Compass,
  Database,
  ExternalLink,
  Globe,
  Menu,
  Pause,
  Play,
  RotateCcw,
  Satellite,
  ShieldCheck,
  Sun,
  Tag,
  Thermometer,
  X,
} from 'lucide-react';
import type {
  MissionSite,
  MissionStats,
  RealLunarOrbiter,
  WorkspaceId,
} from '../types/lunar';
import {
  EXCLUDED_MISSIONS_NOTE,
  FEATURED_MISSION_NAMES,
  MISSIONS,
  SITES_BY_NAME,
} from '../data/missions';
import {
  HISTORIC_LUNAR_ORBITERS,
  LUNAR_CONDITIONS,
  PHASE_PRESETS,
  REAL_LUNAR_ORBITERS,
} from '../data/orbiters';
import { formatCoord } from '../utils/lunarMath';
import { MoonViewport, type MoonViewportHandle } from '../components/three/MoonViewport';
import { StatusLabel } from '../components/ui/StatusLabel';

interface LandingViewProps {
  stats: MissionStats;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  onNavigate: (view: WorkspaceId) => void;
  onInspectMission: (site: MissionSite) => void;
  onOpenSatelliteInspect: () => void;
}

const CAPABILITIES: {
  id: WorkspaceId;
  index: string;
  title: string;
  description: string;
  icon: typeof Globe;
}[] = [
  {
    id: 'moon',
    index: '01',
    title: 'Interactive 3D Lunar Globe',
    description:
      'NASA LROC global color mosaic paired with LOLA relief shading, 47 clickable markers, surface coordinate picking, and active real-life orbiters.',
    icon: Globe,
  },
  {
    id: 'satellite',
    index: '02',
    title: 'Satellite & Orbital Demonstration',
    description:
      'Inspect the 11-part composite SELENE-ORB-1 demonstration orbiter, switch between orbit and exploded assembly views, and study nadir swath mapping.',
    icon: Satellite,
  },
  {
    id: 'southpole',
    index: '03',
    title: 'South Pole Explorer',
    description:
      'Examine Shackleton, de Gerlache, Malapert massif, Connecting ridge, and all five NASA PGDA reference product regions with polar stereographic projection.',
    icon: Compass,
  },
  {
    id: 'geometry',
    index: '04',
    title: 'Solar & Earth Geometry',
    description:
      'Query live NASA/JPL Horizons apparent azimuth and elevation from any selenographic coordinate alongside an educational solar illumination simulator.',
    icon: Sun,
  },
  {
    id: 'engineering',
    index: '05',
    title: 'Mission Engineering Workbench',
    description:
      'Configure slope, Sun, Earth, and hazard clearance thresholds with strict PASS, FAIL, or UNKNOWN states tied directly to loaded evidence.',
    icon: ShieldCheck,
  },
  {
    id: 'data',
    index: '06',
    title: 'NASA Planetary Data Centre',
    description:
      'Verify live connectivity to NASA SVS, PGDA polar terrain archives, and JPL Horizons with transparent resolution and format documentation.',
    icon: Database,
  },
];

export function LandingView({
  stats,
  reducedMotion,
  onToggleReducedMotion,
  onNavigate,
  onInspectMission,
  onOpenSatelliteInspect,
}: LandingViewProps) {
  const heroMoonRef = useRef<MoonViewportHandle | null>(null);
  const [satPlaying, setSatPlaying] = useState(true);
  const [showOrbiterLabels, setShowOrbiterLabels] = useState(true);
  const [selectedOrbiter, setSelectedOrbiter] = useState<RealLunarOrbiter | null>(null);
  const [phaseId, setPhaseId] = useState<string>('gibbous');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const featured = FEATURED_MISSION_NAMES.map((n) => SITES_BY_NAME[n]).filter(Boolean);
  const activePhase = PHASE_PRESETS.find((p) => p.id === phaseId) || PHASE_PRESETS[2];

  const handleSelectOrbiter = (orb: RealLunarOrbiter, scrollTop = false) => {
    setSelectedOrbiter(orb);
    heroMoonRef.current?.focusOrbiter(orb.id);
    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#05070D] text-[#C7D1DE]">
      {/* Clean 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-16 bg-[#05070D]/95 border-b border-[#1C2B42]">
        <div className="max-w-7xl mx-auto h-full px-6 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-base sm:text-lg font-bold tracking-tight text-[#EEF3F9] whitespace-nowrap shrink-0"
          >
            SELENE × LUNAR-SCOPE
          </a>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#C7D1DE]" aria-label="Primary navigation">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="hover:text-[#EEF3F9] transition-colors whitespace-nowrap shrink-0"
            >
              Mission Control
            </button>
            <button
              type="button"
              onClick={() => onNavigate('moon')}
              className="hover:text-[#EEF3F9] transition-colors whitespace-nowrap shrink-0"
            >
              3D Moon
            </button>
            <button
              type="button"
              onClick={() => onNavigate('satellite')}
              className="hover:text-[#EEF3F9] transition-colors whitespace-nowrap shrink-0"
            >
              Satellites
            </button>
            <button
              type="button"
              onClick={() => onNavigate('atlas')}
              className="hover:text-[#EEF3F9] transition-colors whitespace-nowrap shrink-0"
            >
              Mission Atlas
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold bg-[#00D9FF] text-[#05070D] hover:bg-[#38E2FF] transition-colors whitespace-nowrap shrink-0"
            >
              Launch Mission Control
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-2 text-[#C7D1DE] hover:text-[#EEF3F9] border border-[#1C2B42]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#080F1C] border-b border-[#1C2B42] px-6 py-4 space-y-2">
            {(
              [
                ['dashboard', 'Mission Control'],
                ['moon', '3D Moon'],
                ['satellite', 'Satellite Explorer'],
                ['atlas', 'Mission Atlas'],
                ['southpole', 'South Pole Explorer'],
                ['geometry', 'Solar Geometry'],
                ['data', 'NASA Data'],
              ] as [WorkspaceId, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate(id);
                }}
                className="block w-full text-left py-2.5 text-sm font-medium text-[#EEF3F9] border-b border-[#1C2B42] last:border-b-0"
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Interactive 3D Moon + Real-Life Lunar Satellites Hero */}
      <section
        id="top"
        className="relative min-h-[calc(100vh-4rem)] flex flex-col justify-between overflow-hidden border-b border-[#1C2B42]"
      >
        {/* Full-bleed interactive WebGL canvas — drag to rotate, scroll to zoom, click any satellite */}
        <div className="absolute inset-0">
          <MoonViewport
            ref={heroMoonRef}
            mode="hero"
            missions={MISSIONS}
            selectedSite={null}
            layers={{ markers: false, grid: false, labels: false, polarRing: true, wireframe: false, orbiters: true }}
            sunPhaseAngleDeg={activePhase.angleDeg}
            showSatellite
            showOrbiterLabels={showOrbiterLabels}
            activeOrbiterId={selectedOrbiter?.id ?? null}
            satellitePlaying={satPlaying}
            reducedMotion={reducedMotion}
            showEarthBackdrop
            onSelectOrbiter={(orb) => handleSelectOrbiter(orb, false)}
            className="w-full h-full"
          />
        </div>

        {/* Gentle directional scrim only behind the left text column so the interactive Moon & satellites shine clearly */}
        <div
          className="pointer-events-none absolute inset-0 lg:hidden bg-[#05070D]/72"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 hidden lg:block"
          style={{
            background:
              'linear-gradient(90deg, rgba(5,7,13,0.92) 0%, rgba(5,7,13,0.72) 34%, rgba(5,7,13,0.12) 56%, rgba(5,7,13,0.0) 100%)',
          }}
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
          style={{
            background: 'linear-gradient(0deg, rgba(5,7,13,0.94) 0%, rgba(5,7,13,0) 100%)',
          }}
        />

        {/* Editorial Hero Copy — pointer-events-none container with interactive children so canvas stays draggable */}
        <div className="pointer-events-none relative z-10 max-w-7xl mx-auto w-full px-6 pt-12 pb-6 lg:pt-20 flex-1 flex items-center">
          <div className="pointer-events-auto max-w-md lg:max-w-lg space-y-5">
            <p className="text-xs font-medium tracking-wider uppercase text-[#00D9FF]">
              Lunar Exploration Intelligence &amp; Active Orbiters
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#EEF3F9] leading-[1.06]">
              SELENE × LUNAR-SCOPE
            </h1>
            <p className="text-sm sm:text-base text-[#C7D1DE] leading-relaxed">
              Drag to rotate the 3D Moon, adjust solar illumination across real crater terrain, and
              click any of the six active real-life lunar orbiters continuously circling the Moon.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#00D9FF] text-[#05070D] hover:bg-[#38E2FF] transition-colors whitespace-nowrap"
              >
                <span>Launch Mission Control</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('moon')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#0D1626] text-[#EEF3F9] border border-[#2A3F5F] hover:border-[#00D9FF] transition-colors whitespace-nowrap"
              >
                <span>Explore 3D Moon</span>
              </button>
              <a
                href="#lunar-conditions"
                className="inline-flex items-center gap-1.5 px-2 py-2 text-xs font-medium text-[#C7D1DE] hover:text-[#EEF3F9] underline underline-offset-4 whitespace-nowrap"
              >
                <span>Moon Facts &amp; Satellites</span>
              </a>
            </div>

            {/* Real-life Lunar Satellites Quick Selector */}
            <div className="pt-4 border-t border-[#1C2B42]/90 space-y-2">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#8A9BB2]">
                Real-Life Satellites Orbiting Now (nominal illustrative paths)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {REAL_LUNAR_ORBITERS.map((orb) => {
                  const active = selectedOrbiter?.id === orb.id;
                  return (
                    <button
                      key={orb.id}
                      type="button"
                      onClick={() => handleSelectOrbiter(orb, false)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium border transition-colors ${
                        active
                          ? 'bg-[#121F32] text-[#EEF3F9] border-[#00D9FF]'
                          : 'bg-[#080F1C]/92 text-[#C7D1DE] border-[#1C2B42] hover:border-[#2A3F5F] hover:text-[#EEF3F9]'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: orb.color }}
                        aria-hidden="true"
                      />
                      <span>{orb.shortName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Selected Real-Life Satellite Interactive Panel */}
        {selectedOrbiter && (
          <div
            className="absolute top-20 right-4 lg:right-6 z-30 w-[calc(100%-2rem)] max-w-sm bg-[#080F1C]/96 border border-[#2A3F5F] p-5 space-y-3.5"
            role="dialog"
            aria-label={`${selectedOrbiter.name} mission details`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#E5B85C]">
                  {selectedOrbiter.agency} · Nominal orbit (not live telemetry)
                </p>
                <h2 className="text-base font-semibold text-[#EEF3F9] mt-0.5 flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: selectedOrbiter.color }}
                    aria-hidden="true"
                  />
                  <span>{selectedOrbiter.name}</span>
                </h2>
                <p className="text-[11px] text-[#8A9BB2]">
                  {selectedOrbiter.country} · Launched {selectedOrbiter.launchDate} · {selectedOrbiter.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedOrbiter(null);
                  heroMoonRef.current?.resetCamera();
                }}
                aria-label="Close satellite details"
                className="p-1 text-[#8A9BB2] hover:text-[#EEF3F9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-[#C7D1DE]">{selectedOrbiter.purpose}</p>

            <dl className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#1C2B42] text-xs font-mono tabular-nums">
              <div>
                <dt className="font-sans text-[11px] text-[#8A9BB2]">Nominal Orbit</dt>
                <dd className="text-[#EEF3F9] text-[11px]">{selectedOrbiter.altitudeLabel}</dd>
              </div>
              <div>
                <dt className="font-sans text-[11px] text-[#8A9BB2]">Inclination / Period</dt>
                <dd className="text-[#EEF3F9] text-[11px]">
                  {selectedOrbiter.inclinationDeg}° · {selectedOrbiter.periodLabel}
                </dd>
              </div>
            </dl>

            <div className="space-y-1">
              <p className="text-[11px] text-[#8A9BB2]">Key Instruments</p>
              <p className="text-[11px] font-mono text-[#8BE8FF]">
                {selectedOrbiter.instruments.join(' · ')}
              </p>
            </div>

            <p className="text-[11px] text-[#C7D1DE] border-t border-[#1C2B42] pt-2.5">
              {selectedOrbiter.keyFact}
            </p>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onOpenSatelliteInspect}
                className="flex-1 px-3 py-2 text-xs font-semibold bg-[#00D9FF] text-[#05070D] hover:bg-[#38E2FF] transition-colors"
              >
                Open 3D Inspector
              </button>
              <a
                href={selectedOrbiter.referenceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium bg-[#121F32] text-[#EEF3F9] border border-[#1C2B42] hover:border-[#2A3F5F]"
              >
                <span>Source</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        )}

        {/* Bottom Interactive Controls Strip: Solar Lighting Phase + Orbit Controls */}
        <div className="relative z-10 max-w-7xl mx-auto w-full px-6 pb-5 pt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 bg-[#080F1C]/92 border border-[#1C2B42] px-2.5 py-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8A9BB2] pr-1">
              <Sun className="w-3.5 h-3.5 text-[#E5B85C]" />
              <span>Phase:</span>
            </span>
            {PHASE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setPhaseId(preset.id)}
                aria-pressed={phaseId === preset.id}
                className={`px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  phaseId === preset.id
                    ? 'bg-[#00D9FF] text-[#05070D]'
                    : 'text-[#C7D1DE] hover:text-[#EEF3F9]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 bg-[#080F1C]/92 border border-[#1C2B42] px-3 py-1.5 text-xs">
            <button
              type="button"
              onClick={() => setSatPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 text-[#C7D1DE] hover:text-[#00D9FF] whitespace-nowrap"
            >
              {satPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{satPlaying ? 'Pause' : 'Play'}</span>
            </button>
            <span className="text-[#1C2B42]" aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => setShowOrbiterLabels((v) => !v)}
              aria-pressed={showOrbiterLabels}
              className={`inline-flex items-center gap-1 whitespace-nowrap ${
                showOrbiterLabels ? 'text-[#00D9FF]' : 'text-[#8A9BB2] hover:text-[#EEF3F9]'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>Labels</span>
            </button>
            <span className="text-[#1C2B42]" aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => {
                setSelectedOrbiter(null);
                heroMoonRef.current?.resetCamera();
              }}
              className="inline-flex items-center gap-1 text-[#C7D1DE] hover:text-[#00D9FF] whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
            <span className="text-[#1C2B42]" aria-hidden="true">|</span>
            <button
              type="button"
              onClick={onToggleReducedMotion}
              aria-pressed={reducedMotion}
              className={`whitespace-nowrap ${reducedMotion ? 'text-[#00D9FF]' : 'text-[#8A9BB2] hover:text-[#C7D1DE]'}`}
            >
              {reducedMotion ? 'Motion: Off' : 'Reduce motion'}
            </button>
          </div>
        </div>
      </section>

      {/* Section 1: Lunar Conditions & Environment Basics */}
      <section id="lunar-conditions" className="bg-[#080F1C] border-b border-[#1C2B42] py-16">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-medium uppercase tracking-wider text-[#E5B85C] flex items-center gap-1.5">
                <Thermometer className="w-3.5 h-3.5" />
                <span>Lunar Environment &amp; Physical Conditions</span>
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-[#EEF3F9] mt-1">
                Essential Facts About Earth’s Moon
              </h2>
              <p className="text-sm text-[#8A9BB2] mt-2">
                {activePhase.note} The Moon is tidally locked to Earth, showing roughly the same
                near side continuously while exposing extreme thermal, vacuum, and radiation
                conditions across its surface.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('geometry')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#00D9FF] hover:text-[#8BE8FF] whitespace-nowrap"
            >
              <span>Solar &amp; Earth Geometry</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#1C2B42] border border-[#1C2B42]">
            {LUNAR_CONDITIONS.map((item) => (
              <div key={item.id} className="bg-[#0D1626] p-5 space-y-1.5">
                <p className="text-[11px] uppercase tracking-wider text-[#8A9BB2]">
                  {item.category} · {item.label}
                </p>
                <p className="font-mono tabular-nums text-xl font-semibold text-[#EEF3F9]">
                  {item.value}
                </p>
                <p className="text-xs text-[#8A9BB2] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 2: Real-Life Lunar Satellites Directory (Active + Historic) */}
      <section className="py-20 border-b border-[#1C2B42]">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-medium uppercase tracking-wider text-[#00D9FF]">
                Global Lunar Orbiters
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-[#EEF3F9] mt-1">
                Real-Life Satellites Orbiting the Moon
              </h2>
              <p className="text-sm text-[#8A9BB2] mt-2">
                Click any active orbiter below to focus it live on the 3D Moon above. Orbits use
                published nominal inclinations and eccentricities scaled for visualization — never
                claimed as live Deep Space Network telemetry.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSatelliteInspect}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#00D9FF] hover:text-[#8BE8FF] whitespace-nowrap"
            >
              <span>Inspect 3D Spacecraft</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {REAL_LUNAR_ORBITERS.map((orb) => (
              <article
                key={orb.id}
                className="bg-[#0D1626] border border-[#1C2B42] hover:border-[#2A3F5F] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#EEF3F9]">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: orb.color }}
                        aria-hidden="true"
                      />
                      <span>{orb.agency}</span>
                    </span>
                    <span className="font-mono tabular-nums text-[11px] text-[#8A9BB2]">
                      {orb.status} · {orb.launchDate.slice(0, 4)}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-[#EEF3F9]">{orb.name}</h3>
                  <p className="font-mono text-[11px] text-[#8BE8FF]">
                    {orb.altitudeLabel} · {orb.inclinationDeg}° inc · {orb.periodLabel}
                  </p>
                  <p className="text-xs text-[#C7D1DE] leading-relaxed">{orb.purpose}</p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-[#1C2B42] text-xs">
                  <button
                    type="button"
                    onClick={() => handleSelectOrbiter(orb, true)}
                    className="inline-flex items-center gap-1.5 font-medium text-[#00D9FF] hover:text-[#8BE8FF]"
                  >
                    <Satellite className="w-3.5 h-3.5" />
                    <span>Focus on 3D Moon</span>
                  </button>
                  <a
                    href={orb.referenceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#8A9BB2] hover:text-[#EEF3F9]"
                  >
                    <span>Mission page</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </article>
            ))}
          </div>

          {/* Historic Notable Lunar Orbiters Table */}
          <div className="bg-[#080F1C] border border-[#1C2B42]">
            <div className="px-5 py-3.5 border-b border-[#1C2B42] flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#EEF3F9]">
                Landmark Historic Lunar Orbiters
              </h3>
              <span className="text-xs text-[#8A9BB2]">Completed missions that shaped modern maps</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0D1626] border-b border-[#1C2B42] text-[#8A9BB2]">
                    <th className="py-2.5 px-4">Spacecraft</th>
                    <th className="py-2.5 px-4">Agency</th>
                    <th className="py-2.5 px-4">Years</th>
                    <th className="py-2.5 px-4">Orbit</th>
                    <th className="py-2.5 px-4">Key Contribution</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1C2B42]">
                  {HISTORIC_LUNAR_ORBITERS.map((h) => (
                    <tr key={h.name} className="hover:bg-[#0D1626]/60">
                      <td className="py-2.5 px-4 font-medium text-[#EEF3F9] whitespace-nowrap">{h.name}</td>
                      <td className="py-2.5 px-4 text-[#C7D1DE] whitespace-nowrap">{h.agency}</td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-[#8BE8FF] whitespace-nowrap">{h.years}</td>
                      <td className="py-2.5 px-4 text-[#8A9BB2] whitespace-nowrap">{h.orbitType}</td>
                      <td className="py-2.5 px-4 text-[#C7D1DE]">{h.highlight}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Live Surface Catalogue Statistics Strip */}
      <section className="bg-[#080F1C] border-b border-[#1C2B42] py-16">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-semibold text-[#EEF3F9]">
                Documented Lunar Surface Catalogue
              </h2>
              <p className="text-sm text-[#8A9BB2] mt-2">
                All counts below are computed dynamically from the preserved mission catalogue
                using published east-positive selenographic coordinates.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('atlas')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#00D9FF] hover:text-[#8BE8FF] whitespace-nowrap"
            >
              <span>Browse full atlas</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-px bg-[#1C2B42] border border-[#1C2B42]">
            {[
              { label: 'Total records', value: stats.total, tone: 'text-[#EEF3F9]' },
              { label: 'Soft landings', value: stats.softLanding, tone: 'text-emerald-400' },
              { label: 'Crewed landings', value: stats.crewedLanding, tone: 'text-[#00D9FF]' },
              { label: 'Rover positions', value: stats.roverPosition, tone: 'text-blue-400' },
              { label: 'Hard landings', value: stats.hardLanding, tone: 'text-[#E5B85C]' },
              { label: 'Crash / impact', value: stats.crashImpact, tone: 'text-red-400' },
              { label: 'Planned targets', value: stats.plannedTarget, tone: 'text-purple-400' },
            ].map((item) => (
              <div key={item.label} className="bg-[#0D1626] p-5">
                <p className={`font-mono tabular-nums text-3xl font-semibold ${item.tone}`}>
                  {item.value}
                </p>
                <p className="text-xs text-[#8A9BB2] mt-1.5">{item.label}</p>
              </div>
            ))}
          </div>

          <p className="text-xs text-[#8A9BB2] max-w-3xl">{EXCLUDED_MISSIONS_NOTE}</p>
        </div>
      </section>

      {/* Section 4: Featured Landing Sites */}
      <section className="py-20 border-b border-[#1C2B42]">
        <div className="max-w-7xl mx-auto px-6 space-y-10">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#EEF3F9]">
              Featured Reference Sites
            </h2>
            <p className="text-sm text-[#8A9BB2] mt-2">
              Select a documented landing record to open its full scientific dossier, nearby site
              distances, and focused 3D globe coordinates.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {featured.map((site) => (
              <article
                key={site.id}
                className="bg-[#0D1626] border border-[#1C2B42] hover:border-[#2A3F5F] transition-colors flex flex-col justify-between p-6 space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#8A9BB2]">
                    <StatusLabel status={site.status} compact />
                    <span className="font-mono tabular-nums">{site.date}</span>
                  </div>
                  <h3 className="text-lg font-semibold text-[#EEF3F9] leading-snug">{site.name}</h3>
                  <p className="text-xs font-mono tabular-nums text-[#8BE8FF]">
                    {formatCoord(site.lat, site.lon)}
                  </p>
                  <p className="text-xs text-[#C7D1DE] leading-relaxed">{site.notes}</p>
                </div>

                <div className="pt-4 border-t border-[#1C2B42] flex items-center justify-between text-xs">
                  <span className="text-[#8A9BB2] truncate pr-2">{site.agency}</span>
                  <button
                    type="button"
                    onClick={() => onInspectMission(site)}
                    className="inline-flex items-center gap-1 font-medium text-[#00D9FF] hover:text-[#8BE8FF] whitespace-nowrap"
                  >
                    <span>Inspect</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: Integrated Workspaces */}
      <section className="bg-[#080F1C] py-20 border-b border-[#1C2B42]">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#EEF3F9]">
              Integrated Mission-Control Workspaces
            </h2>
            <p className="text-sm text-[#8A9BB2] mt-2">
              Every workspace separates verified NASA source datasets, calculated geometry, and
              explicitly labelled simulation models.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div key={cap.id} className="space-y-3 pt-5 border-t border-[#1C2B42]">
                  <div className="flex items-center justify-between">
                    <span className="font-mono tabular-nums text-xs text-[#8A9BB2]">
                      {cap.index}.
                    </span>
                    <Icon className="w-4 h-4 text-[#00D9FF]" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-semibold text-[#EEF3F9]">{cap.title}</h3>
                  <p className="text-sm text-[#8A9BB2] leading-relaxed">{cap.description}</p>
                  <button
                    type="button"
                    onClick={() => onNavigate(cap.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#00D9FF] hover:text-[#8BE8FF] pt-1"
                  >
                    <span>Open workspace</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-16 bg-[#05070D]">
        <div className="max-w-7xl mx-auto px-6 space-y-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-10 border-b border-[#1C2B42]">
            <div className="max-w-xl">
              <h2 className="text-2xl font-semibold text-[#EEF3F9]">
                Ready to inspect the lunar surface?
              </h2>
              <p className="text-sm text-[#8A9BB2] mt-1.5">
                Launch the full Mission Control console to run live JPL Horizons queries, compare
                landing sites, and evaluate engineering screening criteria.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold bg-[#00D9FF] text-[#05070D] hover:bg-[#38E2FF] transition-colors whitespace-nowrap self-start md:self-auto"
            >
              <span>Launch Mission Control</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-[#8A9BB2]">
            <p>
              SELENE × LUNAR-SCOPE · Educational lunar research platform. Orbital positions and
              global relief are illustrative — not live spacecraft telemetry.
            </p>
            <p>
              Imagery &amp; ephemeris attribution: NASA / GSFC / Arizona State University (LROC),
              LOLA Science Team, and NASA / JPL Horizons (DE441).
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
