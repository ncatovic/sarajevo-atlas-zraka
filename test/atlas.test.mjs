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
