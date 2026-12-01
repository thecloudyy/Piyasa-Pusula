#!/usr/bin/env node
/*
 * The version lives in src-tauri/tauri.conf.json and nowhere else.
 * Run `npm run version:sync` after changing it; this script copies it to the
 * files the npm and Rust toolchains read, plus the label in Ayarlar.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const confPath = join(root, 'src-tauri', 'tauri.conf.json');
const conf = JSON.parse(readFileSync(confPath, 'utf8'));
const version = String(conf.version || '').trim();

if (!/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(version)) {
  console.error(`src-tauri/tauri.conf.json içindeki version geçersiz: "${version}"`);
  process.exit(1);
}

const changes = [];
function record(file, before, after) {
  if (before !== after) changes.push(`${file}: ${before || '—'} → ${after}`);
}

function updateJson(relativePath, mutate) {
  const path = join(root, relativePath);
  const text = readFileSync(path, 'utf8');
  const data = JSON.parse(text);
  const before = JSON.stringify(data);
  mutate(data);
  const after = JSON.stringify(data);
  if (before === after) return;
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
  record(relativePath, JSON.parse(before).version, version);
}

updateJson('package.json', (pkg) => {
  pkg.version = version;
});

updateJson('package-lock.json', (lock) => {
  lock.version = version;
  if (lock.packages && lock.packages['']) lock.packages[''].version = version;
});

const cargoPath = join(root, 'src-tauri', 'Cargo.toml');
const cargo = readFileSync(cargoPath, 'utf8');
const cargoNext = cargo.replace(/(\[package\][\s\S]*?\nversion = ")([^"]*)(")/, (match, head, old, tail) => {
  record('src-tauri/Cargo.toml', old, version);
  return `${head}${version}${tail}`;
});
if (cargoNext !== cargo) writeFileSync(cargoPath, cargoNext);

const htmlPath = join(root, 'src', 'index.html');
const html = readFileSync(htmlPath, 'utf8');
const htmlNext = html.replace(/Sürüm [0-9][^·<]* · Masaüstü piyasa terminali/, (match) => {
  const label = `Sürüm ${version} · Masaüstü piyasa terminali`;
  record('src/index.html', match, label);
  return label;
});
if (htmlNext !== html) writeFileSync(htmlPath, htmlNext);

if (changes.length === 0) {
  console.log(`Sürüm ${version}: tüm dosyalar zaten eşit.`);
} else {
  console.log(`Sürüm ${version} yazıldı:`);
  for (const line of changes) console.log(`  ${line}`);
}
