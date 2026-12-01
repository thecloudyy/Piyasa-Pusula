#!/usr/bin/env node
/*
 * Builds the release body for the tag being released: the commit subjects since
 * the previous tag. The release workflow puts the result in RELEASE_BODY, which
 * tauri-action writes into the GitHub release and into latest.json, so the
 * updater dialog shows what actually changed in that version.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';

const git = (args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

const tag = process.env.GITHUB_REF_NAME || git(['describe', '--tags', '--abbrev=0']);

let previous = '';
try {
  previous = git(['describe', '--tags', '--abbrev=0', `${tag}^`]);
} catch {
  previous = '';
}

const range = previous ? `${previous}..${tag}` : tag;
const subjects = git(['log', range, '--no-merges', '--pretty=format:%s'])
  .split('\n')
  .map((line) => line.trim())
  .filter(Boolean);

const footer = 'Windows yükleyicisi ve imzalı uygulama güncellemesi.';
const body = subjects.length
  ? [`${previous ? `**${previous} → ${tag}**` : `**${tag}**`}`, '', ...subjects.map((line) => `- ${line}`), '', footer].join('\n')
  : footer;

if (process.env.GITHUB_ENV) {
  const delimiter = `RELEASE_BODY_${Date.now()}`;
  appendFileSync(process.env.GITHUB_ENV, `RELEASE_BODY<<${delimiter}\n${body}\n${delimiter}\n`);
} else {
  process.stdout.write(`${body}\n`);
}

console.log(`${tag}: ${subjects.length} commit${previous ? ` (${previous} sonrası)` : ' (ilk sürüm)'}`);
