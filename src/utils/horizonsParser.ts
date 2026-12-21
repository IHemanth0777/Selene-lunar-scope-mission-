import type { EphemerisRawSample, MergedEphemerisSample } from '../types/lunar';

export type HorizonsValidationResult =
  | {
      ok: true;
      params: { target: '10' | '399'; lat: number; lon: number; alt: number; date: string; step: string };
    }
  | { ok: false; error: string };

const ALLOWED_TARGETS = new Set(['10', '399']);
const ALLOWED_STEPS = new Set(['1h', '2h', '3h', '6h', '12h']);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateHorizonsParams(input: {
  target: string;
  lat: string;
  lon: string;
  alt: string;
  date: string;
  step: string;
}): HorizonsValidationResult {
  if (!ALLOWED_TARGETS.has(input.target)) {
    return { ok: false, error: 'Invalid target body. Only Sun (10) and Earth (399) are allowed.' };
  }
  const lat = Number(input.lat);
  const lon = Number(input.lon);
  const alt = Number(input.alt || '0');
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    return { ok: false, error: 'Latitude must be between -90 and +90 degrees.' };
  }
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    return { ok: false, error: 'Longitude must be between -180 and +180 degrees.' };
  }
  if (!Number.isFinite(alt) || alt < -15 || alt > 20) {
    return { ok: false, error: 'Altitude must be between -15 and +20 km.' };
  }
  if (!DATE_RE.test(input.date)) {
    return { ok: false, error: 'Date must use YYYY-MM-DD format.' };
  }
  const parsed = new Date(`${input.date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== input.date) {
    return { ok: false, error: 'Invalid calendar date.' };
  }
  if (!ALLOWED_STEPS.has(input.step)) {
    return { ok: false, error: 'Step must be one of: 1h, 2h, 3h, 6h, 12h.' };
  }
  return {
    ok: true,
    params: { target: input.target as '10' | '399', lat, lon, alt, date: input.date, step: input.step },
  };
}

const MONTH_MAP: Record<string, string> = {
  Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06',
  Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12',
};

function parseHorizonsDate(raw: string): string {
  const m = raw.trim().match(/^(\d{4})-([A-Za-z]{3})-(\d{2})\s+(\d{2}:\d{2})/);
  if (!m) return raw.trim();
  const mm = MONTH_MAP[m[2]] || '01';
  return `${m[1]}-${mm}-${m[3]}T${m[4]}:00Z`;
}

export function parseHorizonsResponse(resultText: string): EphemerisRawSample[] {
  const soe = resultText.indexOf('$$SOE');
  const eoe = resultText.indexOf('$$EOE');
  if (soe === -1 || eoe === -1 || eoe <= soe) {
    throw new Error('JPL Horizons response did not contain an ephemeris data block ($$SOE/$$EOE).');
  }
  const lines = resultText
    .slice(soe + 5, eoe)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const out: EphemerisRawSample[] = [];
  for (const line of lines) {
    const cols = line.split(',').map((c) => c.trim());
    if (cols.length < 5) continue;
    const timeIso = parseHorizonsDate(cols[0]);
    const az = Number(cols[3]);
    const el = Number(cols[4]);
    if (Number.isFinite(az) && Number.isFinite(el)) {
      out.push({ timeIso, az, el });
    }
  }
  if (!out.length) {
    throw new Error('No numeric azimuth/elevation rows were parsed from JPL Horizons output.');
  }
  return out;
}

export function mergeSunEarthSamples(
  sunSamples: EphemerisRawSample[],
  earthSamples: EphemerisRawSample[],
): MergedEphemerisSample[] {
  if (!sunSamples.length || !earthSamples.length) return [];
  return sunSamples.map((s) => {
    const t = Date.parse(s.timeIso);
    let best = earthSamples[0];
    let bestDiff = Math.abs(Date.parse(best.timeIso) - t);
    for (let i = 1; i < earthSamples.length; i += 1) {
      const diff = Math.abs(Date.parse(earthSamples[i].timeIso) - t);
      if (diff < bestDiff) {
        best = earthSamples[i];
        bestDiff = diff;
      }
    }
    return {
      timeIso: s.timeIso,
      sunAz: s.az,
      sunEl: s.el,
      earthAz: best.az,
      earthEl: best.el,
    };
  });
}
