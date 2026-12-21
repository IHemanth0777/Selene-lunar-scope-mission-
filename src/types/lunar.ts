export type MissionStatus =
  | 'Soft landing'
  | 'Crewed landing'
  | 'Rover position'
  | 'Hard landing'
  | 'Crash / impact'
  | 'Planned target';

export type WorkspaceId =
  | 'overview'
  | 'dashboard'
  | 'moon'
  | 'satellite'
  | 'atlas'
  | 'site'
  | 'southpole'
  | 'geometry'
  | 'timeline'
  | 'engineering'
  | 'data';

export interface MissionSite {
  id: string;
  name: string;
  lat: number;
  lon: number;
  alt: number;
  type: string;
  date: string;
  year: number | null;
  status: MissionStatus;
  agency: string;
  region: string;
  notes: string;
  objective: string;
  achievements: string;
  references: { label: string; url: string }[];
}

export interface MissionStats {
  total: number;
  softLanding: number;
  crewedLanding: number;
  roverPosition: number;
  hardLanding: number;
  crashImpact: number;
  plannedTarget: number;
}

export interface MoonLayerState {
  markers: boolean;
  grid: boolean;
  labels: boolean;
  polarRing: boolean;
  wireframe: boolean;
  orbiters?: boolean;
}

export interface EphemerisRawSample {
  timeIso: string;
  az: number;
  el: number;
}

export interface MergedEphemerisSample {
  timeIso: string;
  sunAz: number;
  sunEl: number;
  earthAz: number;
  earthEl: number;
}

export interface TimelineState {
  siteName: string | null;
  date: string;
  status: 'idle' | 'loading' | 'success' | 'error';
  samples: MergedEphemerisSample[];
  error: string | null;
  fetchedAtIso: string | null;
}

export interface EngineeringThresholds {
  maxSlopeDeg: number;
  minSunElDeg: number;
  minEarthElDeg: number;
  hazardRadiusM: number;
}

export interface RequirementRow {
  id: string;
  label: string;
  thresholdText: string;
  measuredText: string;
  status: 'PASS' | 'FAIL' | 'UNKNOWN';
  evidenceSource: string;
  note: string;
}

export interface NasaProbeResult {
  id: string;
  label: string;
  url: string;
  ok: boolean;
  status: number;
  latencyMs: number;
  checkedAtIso: string;
  error?: string;
}

export interface SouthPoleProduct {
  id: string;
  title: string;
  lat: number;
  lon: number;
  products: string;
  resolution: string;
  summary: string;
  reference: string;
  url: string;
}

export interface SatelliteComponentSpec {
  id: string;
  name: string;
  subsystem: string;
  function: string;
  purpose: string;
  principle: string;
  relationship: string;
}

export type OrbiterOrbitType = 'circular' | 'elliptical' | 'nrho' | 'equatorial';

export interface RealLunarOrbiter {
  id: string;
  name: string;
  shortName: string;
  agency: string;
  country: string;
  status: 'Active' | 'Extended' | 'Demonstration';
  launchDate: string;
  lunarArrival: string;
  color: string;
  hex: number;
  orbitType: OrbiterOrbitType;
  altitudeLabel: string;
  semiMajorAxisScale: number; // relative to Moon radius = 1.0
  eccentricity: number;
  inclinationDeg: number;
  ascendingNodeDeg: number;
  argPeriapsisDeg: number;
  initialPhaseRad: number;
  angularSpeed: number; // visual demo rad/s
  periodLabel: string;
  purpose: string;
  instruments: string[];
  modelScale: number;
  shapeVariant: 'lro' | 'orbiter' | 'relay' | 'cubesat' | 'probe';
  keyFact: string;
  referenceUrl: string;
}

export interface HistoricLunarOrbiter {
  name: string;
  agency: string;
  years: string;
  orbitType: string;
  highlight: string;
}

export interface LunarConditionMetric {
  id: string;
  label: string;
  value: string;
  detail: string;
  category: 'Physical' | 'Thermal' | 'Orbital' | 'Surface';
}
