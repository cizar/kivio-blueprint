#!/usr/bin/env node
// Rotates BETTER_AUTH_SECRET to a new random value in every local env file that carries
// it, keeping them in sync. Rotating invalidates all existing sessions signed with the
// old secret — fine for local dev, but never run this against a shared/production secret
// store this way (use `wrangler secret put` there instead, per docs/architecture.md).
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const repoRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const targets = [path.join(repoRoot, '.env'), path.join(repoRoot, 'apps/core/.dev.vars')];

const newSecret = randomBytes(32).toString('base64');

let updatedAny = false;
for (const file of targets) {
  if (!existsSync(file)) {
    continue;
  }

  const contents = readFileSync(file, 'utf8');
  const hasKey = /^BETTER_AUTH_SECRET=.*$/m.test(contents);
  const updated = hasKey
    ? contents.replace(/^BETTER_AUTH_SECRET=.*$/m, `BETTER_AUTH_SECRET=${newSecret}`)
    : `${contents.trimEnd()}\nBETTER_AUTH_SECRET=${newSecret}\n`;

  writeFileSync(file, updated);
  console.log(`updated BETTER_AUTH_SECRET in ${path.relative(repoRoot, file)}`);
  updatedAny = true;
}

if (!updatedAny) {
  console.log('no .env or apps/core/.dev.vars found — nothing to rotate');
  process.exit(1);
}

console.log('done. Restart `wrangler dev` and any running scripts to pick up the new secret.');
