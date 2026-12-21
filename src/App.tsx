import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Compass,
  Database,
  Globe,
  Home,
  LayoutDashboard,
  MapPin,
  Menu,
  Satellite,
  ShieldCheck,
  Sun,
  Table2,
  X,
} from 'lucide-react';
import type {
  EngineeringThresholds,
  EphemerisRawSample,
  MissionSite,
  MoonLayerState,
  NasaProbeResult,
  TimelineState,
  WorkspaceId,
} from './types/lunar';
import { MISSIONS } from './data/missions';
import { computeMissionStats } from './utils/lunarMath';
import { mergeSunEarthSamples } from './utils/horizonsParser';
import type { SatelliteViewMode } from './components/three/SatelliteViewport';
import { MissionDossierDrawer } from './components/MissionDossierDrawer';
import { LandingView } from './views/LandingView';
import { DashboardView } from './views/DashboardView';
import { MoonExplorerView } from './views/MoonExplorerView';
import { SatelliteExplorerView } from './views/SatelliteExplorerView';
import { MissionAtlasView } from './views/MissionAtlasView';
import { SiteIntelligenceView } from './views/SiteIntelligenceView';
import { SouthPoleView } from './views/SouthPoleView';
import { SolarGeometryView } from './views/SolarGeometryView';
import { TimelineView } from './views/TimelineView';
import { EngineeringView } from './views/EngineeringView';
import { NasaDataView } from './views/NasaDataView';

const NAV_ITEMS: { id: WorkspaceId; label: string; icon: typeof Globe }[] = [
  { id: 'overview', label: 'Overview', icon: Home },
  { id: 'dashboard', label: 'Mission Control', icon: LayoutDashboard },
  { id: 'moon', label: '3D Moon', icon: Globe },
  { id: 'satellite', label: 'Satellite Explorer', icon: Satellite },
  { id: 'atlas', label: 'Mission Atlas', icon: Table2 },
  { id: 'site', label: 'Site Intelligence', icon: MapPin },
  { id: 'southpole', label: 'South Pole', icon: Compass },
  { id: 'geometry', label: 'Solar Geometry', icon: Sun },
  { id: 'timeline', label: 'Timeline', icon: Activity },
  { id: 'engineering', label: 'Engineering', icon: ShieldCheck },
  { id: 'data', label: 'NASA Data', icon: Database },
];

const DEFAULT_THRESHOLDS: EngineeringThresholds = {
  maxSlopeDeg: 8,
  minSunElDeg: 5,
  minEarthElDeg: 10,
  hazardRadiusM: 100,
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function getInitialView(): WorkspaceId {
  if (typeof window === 'undefined') return 'overview';
  const params = new URLSearchParams(window.location.search);
  const requested = params.get('view') as WorkspaceId | null;
  if (requested && NAV_ITEMS.some((i) => i.id === requested)) return requested;
  if (params.get('autostart') === '1') return 'dashboard';
  return 'overview';
}

export function App() {
  const stats = useMemo(() => computeMissionStats(MISSIONS), []);

  const [view, setView] = useState<WorkspaceId>(getInitialView);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [satInitialMode, setSatInitialMode] = useState<SatelliteViewMode>('orbit');

  const [selectedSite, setSelectedSite] = useState<MissionSite>(
    () => MISSIONS.find((m) => m.name === 'Apollo 11 · Tranquility Base') || MISSIONS[0],
  );
  const [comparisonSite, setComparisonSite] = useState<MissionSite>(
    () => MISSIONS.find((m) => m.name === 'Chandrayaan-3 · Vikram') || MISSIONS[4],
  );
  const [recentSites, setRecentSites] = useState<MissionSite[]>(() =>
    [
      'Apollo 11 · Tranquility Base',
      'Chandrayaan-3 · Vikram',
      "Chang'e 4",
      'Blue Ghost Mission 1',
    ]
      .map((n) => MISSIONS.find((m) => m.name === n))
      .filter((m): m is MissionSite => Boolean(m)),
  );
  const [dossierOpen, setDossierOpen] = useState(false);

  const [layers, setLayers] = useState<MoonLayerState>({
    markers: true,
    grid: true,
    labels: false,
    polarRing: true,
    wireframe: false,
  });

  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  const [analysisDate, setAnalysisDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [activeSampleIndex, setActiveSampleIndex] = useState(0);
  const [timeline, setTimeline] = useState<TimelineState>({
    siteName: null,
    date: new Date().toISOString().slice(0, 10),
    status: 'idle',
    samples: [],
    error: null,
    fetchedAtIso: null,
  });

  const [thresholds, setThresholds] = useState<EngineeringThresholds>(() =>
    loadJson('selene_thresholds_v1', DEFAULT_THRESHOLDS),
  );
  const [checkedIds, setCheckedIds] = useState<string[]>(() =>
    loadJson('selene_readiness_v1', []),
  );

  const [nasaProbes, setNasaProbes] = useState<Record<string, NasaProbeResult>>({});
  const [probingNasa, setProbingNasa] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem('selene_thresholds_v1', JSON.stringify(thresholds));
    } catch {
      // ignore storage quota errors
    }
  }, [thresholds]);

  useEffect(() => {
    try {
      window.localStorage.setItem('selene_readiness_v1', JSON.stringify(checkedIds));
    } catch {
      // ignore
    }
  }, [checkedIds]);

  const handleSelectSite = useCallback((site: MissionSite, openDrawer = false) => {
    setSelectedSite(site);
    setRecentSites((prev) => [site, ...prev.filter((p) => p.name !== site.name)].slice(0, 6));
    if (openDrawer) setDossierOpen(true);
  }, []);

  const handleFetchEphemeris = useCallback(async () => {
    const targetSite = selectedSite;
    const targetDate = analysisDate;
    setTimeline({
      siteName: targetSite.name,
      date: targetDate,
      status: 'loading',
      samples: [],
      error: null,
      fetchedAtIso: null,
    });
    setActiveSampleIndex(0);

    try {
      const fetchBody = async (target: '10' | '399') => {
        const qs = new URLSearchParams({
          target,
          lat: String(targetSite.lat),
          lon: String(targetSite.lon),
          alt: String(targetSite.alt),
          date: targetDate,
          step: '2h',
        });
        const res = await fetch(`/api/horizons?${qs.toString()}`);
        const json = (await res.json()) as { samples?: EphemerisRawSample[]; error?: string };
        if (!res.ok || !json.samples) {
          throw new Error(json.error || `HTTP ${res.status}`);
        }
        return json.samples;
      };

      const [sun, earth] = await Promise.all([fetchBody('10'), fetchBody('399')]);
      const merged = mergeSunEarthSamples(sun, earth);
      setTimeline({
        siteName: targetSite.name,
        date: targetDate,
        status: 'success',
        samples: merged,
        error: null,
        fetchedAtIso: new Date().toISOString(),
      });
    } catch (err) {
      setTimeline({
        siteName: targetSite.name,
        date: targetDate,
        status: 'error',
        samples: [],
        error: err instanceof Error ? err.message : 'Unable to reach JPL Horizons proxy.',
        fetchedAtIso: null,
      });
    }
  }, [selectedSite, analysisDate]);

  const handleProbeNasa = useCallback(async () => {
    setProbingNasa(true);
    try {
      const res = await fetch('/api/nasa-status');
      const json = (await res.json()) as { results?: NasaProbeResult[] };
      if (res.ok && json.results) {
        setNasaProbes(Object.fromEntries(json.results.map((r) => [r.id, r])));
      }
    } finally {
      setProbingNasa(false);
    }
  }, []);

  const navigate = useCallback((next: WorkspaceId) => {
    setView(next);
    setMobileDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const activeNav = NAV_ITEMS.find((i) => i.id === view) || NAV_ITEMS[1];

  if (view === 'overview') {
    return (
      <>
        <LandingView
          stats={stats}
          reducedMotion={reducedMotion}
          onToggleReducedMotion={() => setReducedMotion((v) => !v)}
          onNavigate={navigate}
          onInspectMission={(site) => {
            handleSelectSite(site, true);
            navigate('moon');
          }}
          onOpenSatelliteInspect={() => {
            setSatInitialMode('inspect');
            navigate('satellite');
          }}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#05070D] text-[#C7D1DE] flex">
      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-[#080F1C] border-r border-[#1C2B42] sticky top-0 h-screen transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-16' : 'w-60'
        }`}
        aria-label="Mission control navigation"
      >
        <div className="h-14 px-3 flex items-center justify-between border-b border-[#1C2B42]">
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => navigate('overview')}
              className="font-display text-sm font-bold tracking-tight text-[#EEF3F9] whitespace-nowrap truncate"
            >
              SELENE × LUNAR-SCOPE
            </button>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 text-[#8A9BB2] hover:text-[#EEF3F9] hover:bg-[#121F32] ml-auto"
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.id === view;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'satellite') setSatInitialMode('orbit');
                  navigate(item.id);
                }}
                title={sidebarCollapsed ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-2.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#00D9FF]/15 text-[#00D9FF]'
                    : 'text-[#C7D1DE] hover:bg-[#0D1626] hover:text-[#EEF3F9]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {!sidebarCollapsed && (
          <div className="p-3 border-t border-[#1C2B42] text-[11px] text-[#8A9BB2]">
            <p className="font-mono tabular-nums text-[#C7D1DE]">{stats.total} documented sites</p>
            <p className="mt-0.5">NASA LROC · JPL DE441</p>
          </div>
        )}
      </aside>

      {/* Mobile navigation drawer */}
      {mobileDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-[#080F1C] border-r border-[#1C2B42] h-full flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b border-[#1C2B42]">
              <span className="font-display text-sm font-bold text-[#EEF3F9]">
                SELENE × LUNAR-SCOPE
              </span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 text-[#8A9BB2] hover:text-[#EEF3F9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = item.id === view;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium ${
                      active ? 'bg-[#00D9FF]/15 text-[#00D9FF]' : 'text-[#C7D1DE]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main content shell */}
      <div className="flex-1 min-w-0 flex flex-col pb-16 lg:pb-0">
        <header className="sticky top-0 z-30 h-14 bg-[#05070D]/95 border-b border-[#1C2B42] px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 text-[#C7D1DE] border border-[#1C2B42]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-sm sm:text-base font-semibold text-[#EEF3F9] truncate">
              {activeNav.label}
            </h1>
          </div>

          <div className="flex items-center gap-3 min-w-0">
            <label htmlFor="global-site-select" className="sr-only">
              Active lunar site
            </label>
            <select
              id="global-site-select"
              value={selectedSite.name}
              onChange={(e) => {
                const found = MISSIONS.find((m) => m.name === e.target.value);
                if (found) handleSelectSite(found, false);
              }}
              className="hidden sm:block max-w-[230px] px-2.5 py-1.5 text-xs bg-[#0D1626] border border-[#1C2B42] text-[#EEF3F9] truncate"
            >
              {MISSIONS.map((m) => (
                <option key={m.id} value={m.name}>
                  {m.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setDossierOpen(true)}
              className="px-3 py-1.5 text-xs font-medium bg-[#121F32] text-[#00D9FF] border border-[#1C2B42] hover:border-[#00D9FF] whitespace-nowrap shrink-0"
            >
              Dossier
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          {view === 'dashboard' && (
            <DashboardView
              stats={stats}
              selectedSite={selectedSite}
              comparisonSite={comparisonSite}
              recentSites={recentSites}
              analysisDate={analysisDate}
              timeline={timeline}
              nasaProbes={nasaProbes}
              reducedMotion={reducedMotion}
              onSelectSite={handleSelectSite}
              onNavigate={navigate}
              onFetchEphemeris={handleFetchEphemeris}
            />
          )}
          {view === 'moon' && (
            <MoonExplorerView
              selectedSite={selectedSite}
              comparisonSite={comparisonSite}
              layers={layers}
              reducedMotion={reducedMotion}
              onChangeLayers={setLayers}
              onSelectSite={handleSelectSite}
            />
          )}
          {view === 'satellite' && (
            <SatelliteExplorerView
              initialMode={satInitialMode}
              reducedMotion={reducedMotion}
            />
          )}
          {view === 'atlas' && (
            <MissionAtlasView
              selectedSite={selectedSite}
              onSelectSite={handleSelectSite}
            />
          )}
          {view === 'site' && (
            <SiteIntelligenceView
              selectedSite={selectedSite}
              comparisonSite={comparisonSite}
              timeline={timeline}
              reducedMotion={reducedMotion}
              onSelectSite={(s) => handleSelectSite(s, false)}
              onSelectComparison={setComparisonSite}
              onSwapSites={() => {
                setSelectedSite(comparisonSite);
                setComparisonSite(selectedSite);
              }}
            />
          )}
          {view === 'southpole' && (
            <SouthPoleView
              selectedSite={selectedSite}
              reducedMotion={reducedMotion}
              onSelectSite={handleSelectSite}
            />
          )}
          {view === 'geometry' && (
            <SolarGeometryView
              selectedSite={selectedSite}
              analysisDate={analysisDate}
              timeline={timeline}
              activeSampleIndex={activeSampleIndex}
              reducedMotion={reducedMotion}
              onChangeDate={setAnalysisDate}
              onFetchEphemeris={handleFetchEphemeris}
              onChangeSampleIndex={setActiveSampleIndex}
            />
          )}
          {view === 'timeline' && (
            <TimelineView
              selectedSite={selectedSite}
              analysisDate={analysisDate}
              timeline={timeline}
              activeSampleIndex={activeSampleIndex}
              onChangeDate={setAnalysisDate}
              onFetchEphemeris={handleFetchEphemeris}
              onChangeSampleIndex={setActiveSampleIndex}
            />
          )}
          {view === 'engineering' && (
            <EngineeringView
              selectedSite={selectedSite}
              thresholds={thresholds}
              checkedIds={checkedIds}
              timeline={timeline}
              onSaveThresholds={setThresholds}
              onToggleChecklist={(id) =>
                setCheckedIds((prev) =>
                  prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
                )
              }
            />
          )}
          {view === 'data' && (
            <NasaDataView
              probes={nasaProbes}
              probing={probingNasa}
              onRunProbe={handleProbeNasa}
            />
          )}
        </main>
      </div>

      {/* Slim mobile bottom navigation (5 primary targets, <= 56px tall) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-[#080F1C] border-t border-[#1C2B42] grid grid-cols-5"
        aria-label="Mobile quick navigation"
      >
        {(
          [
            ['dashboard', 'Control', LayoutDashboard],
            ['moon', '3D Moon', Globe],
            ['satellite', 'Orbiter', Satellite],
            ['atlas', 'Atlas', Table2],
          ] as [WorkspaceId, string, typeof Globe][]
        ).map(([id, label, Icon]) => {
          const active = view === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => navigate(id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                active ? 'text-[#00D9FF]' : 'text-[#8A9BB2]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[#8A9BB2]"
        >
          <Menu className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Global slide-out Mission Dossier Drawer */}
      <MissionDossierDrawer
        site={selectedSite}
        open={dossierOpen}
        onClose={() => setDossierOpen(false)}
        onViewOn3DMoon={(site) => {
          handleSelectSite(site, false);
          setDossierOpen(false);
          navigate('moon');
        }}
        onCompareSite={(site) => {
          if (site.name !== selectedSite.name) {
            setComparisonSite(site);
          }
          setDossierOpen(false);
          navigate('site');
        }}
        onOpenSiteIntel={(site) => {
          handleSelectSite(site, false);
          setDossierOpen(false);
          navigate('site');
        }}
        onSelectNearby={(site) => handleSelectSite(site, true)}
      />
    </div>
  );
}

export default App;
