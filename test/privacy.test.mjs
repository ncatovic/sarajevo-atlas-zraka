import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

// Provjeri sadržaj Git indeksa, uključujući izmjene pripremljene za commit.
// Poruke navode samo putanju i vrstu problema.
const privatePath = /(?:^|\/)(?:\.openai|\.sites-checkout|\.wrangler|\.vercel|\.ssh|\.aws|\.secrets|\.env(?:\..*)?|\.dev\.vars(?:\..*)?|\.netrc|\.npmrc|(?:secrets|credentials|service-account[^/]*)\.json)(?:\/|$)|\.(?:pem|key|p12|pfx|jks|kdbx|har|tar|tar\.gz|zip|bak)$/i;
const checks = [
  ['privatni ključ', /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/],
  ['konfiguracija hostinga', /(?:appgprj_|appgdep_|oaiapp_)[a-f0-9]{20,}/i],
  ['pristupni podaci', /(?:gh[pousr]_|github_pat_|sk-(?:proj-)?|xox[baprs]-|AKIA|ASIA|AIza|glpat-|shpat_)[A-Za-z0-9_-]{16,}/],
  ['autorizacija', /Bearer\s+[A-Za-z0-9._+/-]{20,}|eyJ[\w-]{10,}\.[\w-]{12,}\.[\w-]{8,}/i],
  ['vrijednost tajne', /(?:token|secret|password|api[-_]?key|private[-_]?key|x-amz-signature|client_secret)["']?\s*[:=]\s*["']?[a-z0-9_+./%=-]{16,}/i]
];

test('Git indeks ne sadrži poznate obrasce pristupnih podataka', t => {
  if (!existsSync('.git')) return t.skip('Pokreni iz kloniranog repozitorija');
  const git = (...args) => execFileSync('git', args, { maxBuffer: 64 * 1024 * 1024 });
  const findings = [];
  for (const entry of git('ls-files', '-s', '-z').toString().split('\0').filter(Boolean)) {
    const path = entry.slice(entry.indexOf('\t') + 1);
    if (privatePath.test(path)) findings.push(path + ' (privatna datoteka)');
    const blob = git('cat-file', 'blob', entry.split(' ')[1]);
    const bytes = blob[0] === 31 && blob[1] === 139 ? gunzipSync(blob) : blob;
    const text = bytes.toString('latin1');
    for (const [kind, pattern] of checks) {
      if (pattern.test(text)) findings.push(path + ' (' + kind + ')');
    }
  }
  assert.deepEqual(findings, []);
});
