import type {
  EngineeringThresholds,
  MergedEphemerisSample,
  MissionSite,
  MissionStats,
  MissionStatus,
  RequirementRow,
} from '../types/lunar';

export const LUNAR_MEAN_RADIUS_KM = 1737.4;

export function normalizeEastLongitude(lonDeg: number): number {
  if (lonDeg >= -180 && lonDeg < 180) return lonDeg;
  return ((((lonDeg + 180) % 360) + 360) % 360) - 180;
}

/**
 * Selenographic ME frame -> Three.js right-handed Cartesian coordinates:
 * prime meridian (0° lon) faces +X, North Pole (+90° lat) faces +Y, +90° E faces -Z.
 */
export function latLonToCartesian(latDeg: number, lonDeg: number, radius = 1): { x: number; y: number; z: number } {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (normalizeEastLongitude(lonDeg) * Math.PI) / 180;
  const cosLat = Math.cos(lat);
  return {
    x: radius * cosLat * Math.cos(lon),
    y: radius * Math.sin(lat),
    z: -radius * cosLat * Math.sin(lon),
  };
}

export function cartesianToLatLon(x: number, y: number, z: number): { lat: number; lon: number } {
  const r = Math.hypot(x, y, z) || 1;
  const lat = (Math.asin(Math.max(-1, Math.min(1, y / r))) * 180) / Math.PI;
  const lon = normalizeEastLongitude((Math.atan2(-z, x) * 180) / Math.PI);
  return { lat, lon };
}

export function formatCoord(lat: number, lon: number, decimals = 4): string {
  const latStr = `${Math.abs(lat).toFixed(decimals)}° ${lat >= 0 ? 'N' : 'S'}`;
  const lonNorm = normalizeEastLongitude(lon);
  const lonStr = `${Math.abs(lonNorm).toFixed(decimals)}° ${lonNorm >= 0 ? 'E' : 'W'}`;
  return `${latStr}, ${lonStr}`;
}

export function formatSignedCoord(lat: number, lon: number, decimals = 4): string {
  return `${lat.toFixed(decimals)}°, ${normalizeEastLongitude(lon).toFixed(decimals)}°`;
}

export function haversineLunarKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLon = (normalizeEastLongitude(lon2) - normalizeEastLongitude(lon1)) * toRad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) ** 2;
  return 2 * LUNAR_MEAN_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function computeNearbySites(
  target: MissionSite,
  all: MissionSite[],
  limit = 5,
): { site: MissionSite; distanceKm: number }[] {
  return all
    .filter((m) => m.name !== target.name)
    .map((site) => ({
      site,
      distanceKm: haversineLunarKm(target.lat, target.lon, site.lat, site.lon),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

export function computeMissionStats(missions: MissionSite[]): MissionStats {
  const stats: MissionStats = {
    total: missions.length,
    softLanding: 0,
    crewedLanding: 0,
    roverPosition: 0,
    hardLanding: 0,
    crashImpact: 0,
    plannedTarget: 0,
  };
  for (const m of missions) {
    if (m.status === 'Soft landing') stats.softLanding += 1;
    else if (m.status === 'Crewed landing') stats.crewedLanding += 1;
    else if (m.status === 'Rover position') stats.roverPosition += 1;
    else if (m.status === 'Hard landing') stats.hardLanding += 1;
    else if (m.status === 'Crash / impact') stats.crashImpact += 1;
    else if (m.status === 'Planned target') stats.plannedTarget += 1;
  }
  return stats;
}

export function filterAndSortMissions(
  missions: MissionSite[],
  opts: {
    query?: string;
    status?: MissionStatus | 'All';
    agency?: string | 'All';
    sortBy?: 'name' | 'date' | 'lat' | 'lon' | 'status';
    sortDir?: 'asc' | 'desc';
  },
): MissionSite[] {
  const q = (opts.query || '').trim().toLowerCase();
  const filtered = missions.filter((m) => {
    if (opts.status && opts.status !== 'All' && m.status !== opts.status) return false;
    if (opts.agency && opts.agency !== 'All' && m.agency !== opts.agency) return false;
    if (q) {
      const hay = `${m.name} ${m.agency} ${m.region} ${m.type} ${m.notes}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const dir = opts.sortDir === 'desc' ? -1 : 1;
  const sortBy = opts.sortBy || 'date';
  return [...filtered].sort((a, b) => {
    if (sortBy === 'lat') return (a.lat - b.lat) * dir;
    if (sortBy === 'lon') return (a.lon - b.lon) * dir;
    if (sortBy === 'name') return a.name.localeCompare(b.name) * dir;
    if (sortBy === 'status') return a.status.localeCompare(b.status) * dir;
    const da = a.date === 'Not landed' ? '9999-12-31' : a.date;
    const db = b.date === 'Not landed' ? '9999-12-31' : b.date;
    return da.localeCompare(db) * dir;
  });
}

export function bodyDirectionFromAzEl(azDeg: number, elDeg: number): { x: number; y: number; z: number } {
  const az = (azDeg * Math.PI) / 180;
  const el = (elDeg * Math.PI) / 180;
  const cosEl = Math.cos(el);
  return {
    x: cosEl * Math.sin(az),
    y: Math.sin(el),
    z: cosEl * Math.cos(az),
  };
}

export function evaluateEngineeringRequirements(
  thresholds: EngineeringThresholds,
  sample: MergedEphemerisSample | null,
): RequirementRow[] {
  const sunStatus: RequirementRow['status'] = sample
    ? sample.sunEl >= thresholds.minSunElDeg
      ? 'PASS'
      : 'FAIL'
    : 'UNKNOWN';

  const earthStatus: RequirementRow['status'] = sample
    ? sample.earthEl >= thresholds.minEarthElDeg
      ? 'PASS'
      : 'FAIL'
    : 'UNKNOWN';

  return [
    {
      id: 'slope',
      label: 'Local surface slope (DEM <= 5 m/px)',
      thresholdText: `<= ${thresholds.maxSlopeDeg.toFixed(1)}°`,
      measuredText: 'No local DEM loaded',
      status: 'UNKNOWN',
      evidenceSource: 'Required: PGDA / LOLA 5 m DEM',
      note: 'Global 8-bit relief image is not valid for landing-site slope screening.',
    },
    {
      id: 'sun-el',
      label: 'Solar elevation (ideal horizon)',
      thresholdText: `>= ${thresholds.minSunElDeg.toFixed(1)}°`,
      measuredText: sample ? `${sample.sunEl.toFixed(2)}°` : 'Awaiting Horizons query',
      status: sunStatus,
      evidenceSource: sample ? 'NASA/JPL Horizons DE441' : 'Load Timeline / Solar Geometry',
      note: 'Evaluated against ideal smooth sphere horizon (local ridge masking excluded).',
    },
    {
      id: 'earth-el',
      label: 'Earth direct visibility (ideal horizon)',
      thresholdText: `>= ${thresholds.minEarthElDeg.toFixed(1)}°`,
      measuredText: sample ? `${sample.earthEl.toFixed(2)}°` : 'Awaiting Horizons query',
      status: earthStatus,
      evidenceSource: sample ? 'NASA/JPL Horizons DE441' : 'Load Timeline / Solar Geometry',
      note: 'Does not account for relay orbiter options such as Queqiao-2.',
    },
    {
      id: 'hazards',
      label: 'Crater & boulder hazard clearance',
      thresholdText: `>= ${thresholds.hazardRadiusM.toFixed(0)} m clear`,
      measuredText: 'No NAC hazard map loaded',
      status: 'UNKNOWN',
      evidenceSource: 'Required: LROC NAC 0.5 m/px imagery',
      note: 'Manual photogrammetry or hazard-detection lidar product required.',
    },
  ];
}

export function escapeCsvCell(value: unknown): string {
  const s = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function buildCatalogueCsv(missions: MissionSite[]): string {
  const header = ['Name', 'Latitude_N', 'Longitude_E', 'Status', 'Date', 'Agency', 'Region', 'Type', 'Notes'];
  const rows = missions.map((m) =>
    [m.name, m.lat.toFixed(4), m.lon.toFixed(4), m.status, m.date, m.agency, m.region, m.type, m.notes]
      .map(escapeCsvCell)
      .join(','),
  );
  return [header.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function buildEphemerisCsv(
  siteName: string,
  lat: number,
  lon: number,
  samples: MergedEphemerisSample[],
): string {
  const header = ['Site', 'Lat_N', 'Lon_E', 'Time_UTC', 'Sun_Az_Deg', 'Sun_El_Deg', 'Earth_Az_Deg', 'Earth_El_Deg'];
  const rows = samples.map((s) =>
    [
      siteName,
      lat.toFixed(4),
      lon.toFixed(4),
      s.timeIso,
      s.sunAz.toFixed(3),
      s.sunEl.toFixed(3),
      s.earthAz.toFixed(3),
      s.earthEl.toFixed(3),
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [header.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function triggerCsvDownload(filename: string, csvText: string): void {
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 500);
}
