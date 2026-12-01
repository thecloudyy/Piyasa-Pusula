#!/usr/bin/env node
/*
 * The version lives in src-tauri/tauri.conf.json and nowhere else.
 * Run `npm run version:sync` after changing it; this script copies it to the
 * files the npm and Rust toolchains read, plus the label in Ayarlar.
 * `npm run version:check` (used by the release workflow) verifies instead and
 * exits non-zero when any of them drifted.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const checkOnly = process.argv.includes('--check');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const confPath = join(root, 'src-tauri', 'tauri.conf.json');
const conf = JSON.parse(readFileSync(confPath, 'utf8'));
const version = String(conf.version || '').trim();

if (!/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(version)) {
  console.error(`src-tauri/tauri.conf.json içindeki version geçersiz: "${version}"`);
  process.exit(1);
}

const changes = [];
const mismatches = [];

/* Records the difference and answers whether the file actually needs a write. */
function compare(file, current, expected = version) {
  const found = current === undefined || current === null ? '' : String(current);
  if (found === expected) return false;
  const line = `${file}: ${found || '—'} → ${expected}`;
  changes.push(line);
  mismatches.push(line);
  return true;
}

function updateJson(relativePath, current, mutate) {
  const path = join(root, relativePath);
  const text = readFileSync(path, 'utf8');
  const data = JSON.parse(text);
  const differs = current(data);
  if (!differs || checkOnly) return;
  const before = JSON.stringify(data);
  mutate(data);
  if (before === JSON.stringify(data)) return;
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
}

updateJson(
  'package.json',
  (pkg) => compare('package.json', pkg.version),
  (pkg) => { pkg.version = version; },
);

updateJson(
  'package-lock.json',
  (lock) => {
    const rootDiffers = compare('package-lock.json', lock.version);
    const entryDiffers = lock.packages && lock.packages['']
      ? compare('package-lock.json packages[""]', lock.packages[''].version)
      : false;
    return rootDiffers || entryDiffers;
  },
  (lock) => {
    lock.version = version;
    if (lock.packages && lock.packages['']) lock.packages[''].version = version;
  },
);

const cargoPath = join(root, 'src-tauri', 'Cargo.toml');
const cargo = readFileSync(cargoPath, 'utf8');
const cargoMatch = cargo.match(/\[package\][\s\S]*?\nversion = "([^"]*)"/);
if (!cargoMatch) {
  console.error('src-tauri/Cargo.toml içinde [package] version bulunamadı.');
  process.exit(1);
}
if (compare('src-tauri/Cargo.toml', cargoMatch[1]) && !checkOnly) {
  writeFileSync(cargoPath, cargo.replace(/(\[package\][\s\S]*?\nversion = ")([^"]*)(")/, `$1${version}$3`));
}

const htmlPath = join(root, 'src', 'index.html');
const html = readFileSync(htmlPath, 'utf8');
const htmlMatch = html.match(/Sürüm ([^·<]+) · Masaüstü piyasa terminali/);
if (!htmlMatch) {
  console.error('src/index.html içinde sürüm etiketi bulunamadı.');
  process.exit(1);
}
if (compare('src/index.html', htmlMatch[1].trim()) && !checkOnly) {
  writeFileSync(htmlPath, html.replace(/Sürüm [0-9][^·<]* · Masaüstü piyasa terminali/, `Sürüm ${version} · Masaüstü piyasa terminali`));
}

if (checkOnly) {
  if (mismatches.length > 0) {
    console.error(`Sürüm uyuşmuyor (kaynak: tauri.conf.json = ${version}). \`npm run version:sync\` çalıştırın:`);
    for (const line of mismatches) console.error(`  ${line}`);
    process.exit(1);
  }
  console.log(`Sürüm ${version}: tüm dosyalar uyumlu.`);
} else if (changes.length === 0) {
  console.log(`Sürüm ${version}: tüm dosyalar zaten eşit.`);
} else {
  console.log(`Sürüm ${version} yazıldı:`);
  for (const line of changes) console.log(`  ${line}`);
}
