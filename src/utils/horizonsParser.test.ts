import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mergeSunEarthSamples,
  parseHorizonsResponse,
  validateHorizonsParams,
} from './horizonsParser';

test('validateHorizonsParams enforces strict allowlists and bounds', () => {
  assert.equal(
    validateHorizonsParams({
      target: '10',
      lat: '0.6742',
      lon: '23.4731',
      alt: '0',
      date: '2026-12-20',
      step: '2h',
    }).ok,
    true,
  );
  assert.equal(
    validateHorizonsParams({
      target: '499',
      lat: '0',
      lon: '0',
      alt: '0',
      date: '2026-12-20',
      step: '2h',
    }).ok,
    false,
  );
  assert.equal(
    validateHorizonsParams({
      target: '10',
      lat: '95',
      lon: '0',
      alt: '0',
      date: '2026-12-20',
      step: '2h',
    }).ok,
    false,
  );
});

test('parseHorizonsResponse parses $$SOE/$$EOE CSV observer rows', () => {
  const sample = [
    'Header line',
    '$$SOE',
    ' 2026-Dec-20 00:00, , , 120.5, 14.25',
    ' 2026-Dec-20 02:00, , , 121.0, 15.0',
    '$$EOE',
    'Footer',
  ].join('\n');
  const rows = parseHorizonsResponse(sample);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].timeIso, '2026-12-20T00:00:00Z');
  assert.equal(rows[0].az, 120.5);
  assert.equal(rows[0].el, 14.25);
});

test('parseHorizonsResponse throws on missing table', () => {
  assert.throws(() => parseHorizonsResponse('no table here'));
});

test('mergeSunEarthSamples pairs nearest Earth timestamp', () => {
  const merged = mergeSunEarthSamples(
    [{ timeIso: '2026-12-20T00:00:00Z', az: 90, el: 10 }],
    [
      { timeIso: '2026-12-20T00:00:00Z', az: 270, el: 60 },
      { timeIso: '2026-12-20T06:00:00Z', az: 275, el: 58 },
    ],
  );
  assert.equal(merged.length, 1);
  assert.equal(merged[0].earthEl, 60);
});
