import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import api from '../api/sati.js';

test('Vercel objavljuje samo klijentske datoteke', () => {
  const { outputDirectory } = JSON.parse(readFileSync('vercel.json', 'utf8'));
  assert.equal(outputDirectory, 'dist/client');
  for (const path of ['index.html', 'atlas.js', 'terrain.bin', 'arhiva/2026.bin']) {
    assert.ok(statSync(outputDirectory + '/' + path).size > 0);
  }
});

test('Vercel API provjerava datum i vraća satna mjerenja FHMZ-a', async t => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original });
  const url = 'https://example.invalid/api/sati';
  const request = suffix => api.fetch(new Request(url + suffix));
  let calls = 0;
  globalThis.fetch = async path => {
    calls++;
    const rows = path.includes('HourlyMeasured')
      ? [{ date: '2026-12-17T00:00:00', id: 12, pollutant: 'PM₂.₅', value: 55.9 }]
      : [];
    return Response.json(rows);
  };
  assert.equal((await request('?datum=neispravno')).status, 400);
  assert.equal((await api.fetch(new Request(url, { method: 'POST' }))).status, 405);
  assert.equal(calls, 0);
  const response = await request('?datum=2026-12-17');
  assert.equal(response.status, 200);
  const { records } = await response.json();
  assert.deepEqual(records, [[Date.UTC(2026, 11, 17) / 3600000, 0, 0, 55.9, true]]);
});
