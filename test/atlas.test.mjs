import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { localServer } from '../local.mjs';
import { getYear, read, raw, weather, cutoff, refresh, last } from '../dist/client/archive.js';

test('Karta, reljef, godišnja arhiva i API', async t => {
  const server = localServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const original = globalThis.fetch;
  t.after(() => {globalThis.fetch = original; server.close()});
  globalThis.fetch = (path, opts) => original(new URL(path, base), opts);
  assert.match(await (await fetch('/')).text(), /Atlas zraka/);
  assert.equal((await fetch('terrain.bin')).headers.get('content-length'), String(1408 * 1280 * 2));
  assert.equal((await fetch('/api/sati?datum=neispravno')).status, 400);
  assert.equal((await fetch('/worker/live.mjs')).status, 404);
  for (let year = 2014; year <= 2026; ++year) await getYear(year);
  const evening = Date.parse('2024-12-18T21:00:00Z') / 3600000;
  assert.equal(read(evening, 0, 0), 476.5);
  assert.equal(raw(evening, 0, 0), false);
  assert.equal(read(evening, 1, 0), 342.8);
  assert.ok(Number.isFinite(weather(evening).wind));
  globalThis.fetch = async () => Response.json({
    asOf: new Date((cutoff + 1) * 3600000).toISOString().slice(0, 19),
    records: [[cutoff + 1, 0, 0, 18.4, true], [evening, 0, 0, 1, true]], weather: []
  });
  await refresh();
  assert.equal(last, cutoff + 1);
  assert.equal(read(last, 0, 0), 18.4);
  assert.equal(raw(last, 0, 0), true);
  assert.equal(read(evening, 0, 0), 476.5);
});

test('API ne vraća interne greške izvora ni privatna zaglavlja', async t => {
  const api = (await import('../dist/server/index.js')).default;
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original });
  const sent = [];
  globalThis.fetch = async (_url, options) => {
    sent.push(new Headers(options.headers));
    throw new Error('Interni detalji koji se ne smiju objaviti');
  };
  const req = new Request('https://example.invalid/api/sati?datum=2026-12-17',
    { headers: { Authorization: 'test', Cookie: 'test=1' } });
  const response = await api.fetch(req, {});
  assert.ok(sent.length > 0);
  for (const headers of sent) {
    assert.equal(headers.has('authorization') || headers.has('cookie'), false);
  }
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), {
    error: 'FHMZ trenutno nije dostupan', datum: '2026-12-17'
  });
});
