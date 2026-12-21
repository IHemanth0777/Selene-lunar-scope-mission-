import test from 'node:test';
import assert from 'node:assert/strict';
import { MISSIONS } from '../data/missions';
import { REAL_LUNAR_ORBITERS, sampleOrbiterPosition } from '../data/orbiters';
import {
  bodyDirectionFromAzEl,
  buildCatalogueCsv,
  cartesianToLatLon,
  computeMissionStats,
  escapeCsvCell,
  evaluateEngineeringRequirements,
  filterAndSortMissions,
  haversineLunarKm,
  latLonToCartesian,
  normalizeEastLongitude,
} from './lunarMath';

test('preserves all 47 authoritative SITE_ROWS including Luna 21', () => {
  assert.equal(MISSIONS.length, 47);
  assert.ok(MISSIONS.some((m) => m.name === 'Luna 21' && m.lat === 25.9994 && m.lon === 30.4076));
});

test('computeMissionStats dynamically matches all 47 records', () => {
  const s = computeMissionStats(MISSIONS);
  assert.equal(s.total, 47);
  assert.equal(
    s.softLanding + s.crewedLanding + s.roverPosition + s.hardLanding + s.crashImpact + s.plannedTarget,
    47,
  );
  assert.equal(s.crewedLanding, 6);
  assert.equal(s.plannedTarget, 5);
});

test('latLonToCartesian and cartesianToLatLon round-trip accurately', () => {
  const sample = [
    { lat: 0.6742, lon: 23.4731 },
    { lat: -69.3741, lon: 32.32 },
    { lat: -45.4562, lon: 177.5885 },
    { lat: 43.0576, lon: -51.9161 },
  ];
  for (const pt of sample) {
    const c = latLonToCartesian(pt.lat, pt.lon, 1);
    const back = cartesianToLatLon(c.x, c.y, c.z);
    assert.ok(Math.abs(back.lat - pt.lat) < 1e-6);
    assert.ok(Math.abs(back.lon - pt.lon) < 1e-6);
  }
});

test('normalizeEastLongitude maps into [-180, 180)', () => {
  assert.equal(normalizeEastLongitude(23.4731), 23.4731);
  assert.equal(normalizeEastLongitude(180), -180);
  assert.equal(normalizeEastLongitude(190), -170);
  assert.equal(normalizeEastLongitude(-190), 170);
});

test('haversineLunarKm yields zero for identical points and close distance for Apollo 12 / Surveyor 3', () => {
  assert.equal(haversineLunarKm(0, 0, 0, 0), 0);
  const d = haversineLunarKm(-3.0128, -23.4219, -3.0162, -23.418);
  assert.ok(d > 0.1 && d < 0.3, `Expected ~0.16 km, got ${d}`);
});

test('filterAndSortMissions filters by query and status', () => {
  const res = filterAndSortMissions(MISSIONS, { query: 'Luna 21' });
  assert.equal(res.length, 1);
  assert.equal(res[0].name, 'Luna 21');
  const planned = filterAndSortMissions(MISSIONS, { status: 'Planned target' });
  assert.equal(planned.length, 5);
});

test('bodyDirectionFromAzEl returns unit vector pointing up at 90 deg elevation', () => {
  const v = bodyDirectionFromAzEl(0, 90);
  assert.ok(Math.abs(v.y - 1) < 1e-9);
  assert.ok(Math.abs(Math.hypot(v.x, v.y, v.z) - 1) < 1e-9);
});

test('evaluateEngineeringRequirements strictly keeps UNKNOWN when evidence is absent', () => {
  const rows = evaluateEngineeringRequirements(
    { maxSlopeDeg: 8, minSunElDeg: 5, minEarthElDeg: 10, hazardRadiusM: 100 },
    null,
  );
  assert.ok(rows.every((r) => r.status === 'UNKNOWN'));
});

test('escapeCsvCell neutralizes formula prefixes and buildCatalogueCsv has 48 lines', () => {
  assert.equal(escapeCsvCell('=CMD()'), `"'=CMD()"`);
  assert.equal(escapeCsvCell('+1+1'), `"'+1+1"`);
  assert.equal(buildCatalogueCsv(MISSIONS).split('\n').length, 48);
});

test('real lunar orbiter constellation stays safely outside the Moon radius (r > 1.08)', () => {
  assert.ok(REAL_LUNAR_ORBITERS.length >= 6);
  for (const orb of REAL_LUNAR_ORBITERS) {
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      const p = sampleOrbiterPosition(orb, a);
      const r = Math.hypot(p.x, p.y, p.z);
      assert.ok(r > 1.08, `${orb.id} clipped Moon at angle ${a}: r=${r}`);
    }
  }
});
