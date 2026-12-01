import assert from 'node:assert/strict';
import test from 'node:test';
import {
  bistHalfDays,
  bistHolidays,
  bybitInterval,
  effectiveSample,
  higherInterval,
  equityCurve,
  isValidBacktestRecord,
  marketGroupKey,
  rankScanRows,
  sampleNote,
  sensitivitySpread,
  tradeCostR,
  trendTemplate,
  versionLabel,
  scoreWaitingNotes,
  sessionFromLink,
  splitWalkForward,
  trustedLinkKind,
  weightFromStats,
} from '../src/shared.js';

const record = (patch = {}) => ({
  symbol: 'BTCUSDT',
  interval: '1h',
  best: 'FVG',
  avgR: 0.42,
  trades: 61,
  candles: 5000,
  systems: { fvg: { count: 61, avgR: 0.42, winRate: 55.7 } },
  ...patch,
});

test('valid records pass and malformed ones are refused', () => {
  assert.equal(isValidBacktestRecord(record()), true);
  assert.equal(isValidBacktestRecord(record({ symbol: 'btc/usdt' })), false);
  assert.equal(isValidBacktestRecord(record({ interval: '2h' })), false);
  assert.equal(isValidBacktestRecord(record({ avgR: 11 })), false);
  assert.equal(isValidBacktestRecord(record({ candles: 0 })), false);
  assert.equal(isValidBacktestRecord(record({ systems: [] })), false);
  assert.equal(isValidBacktestRecord(record({ systems: { fvg: { count: 1, avgR: 0, winRate: 101 } } })), false);
  assert.equal(isValidBacktestRecord(null), false);
});

test('a redirect address yields its tokens, other text does not', () => {
  const link = 'http://127.0.0.1:1420/#access_token=abc&expires_in=3600&refresh_token=def&token_type=bearer&type=magiclink';
  assert.deepEqual(sessionFromLink(link), { access_token: 'abc', refresh_token: 'def', expires_in: 3600 });
  assert.equal(sessionFromLink('https://example.com/'), null);
  assert.equal(sessionFromLink('piyasapusula://auth/callback#access_token=abc'), null);
});

test('only links in the shape the app hands out are adopted', () => {
  const app = 'piyasapusula://auth/callback#access_token=abc&refresh_token=def&type=magiclink';
  assert.equal(trustedLinkKind(app), 'app');
  const address = 'http://127.0.0.1:1420/#access_token=abc&refresh_token=def&type=magiclink';
  assert.equal(trustedLinkKind(address), 'address');
  assert.equal(trustedLinkKind('http://127.0.0.1:1420/#access_token=abc&refresh_token=def'), null);
  assert.equal(trustedLinkKind('https://evil.example/#access_token=abc&refresh_token=def&type=magiclink'), null);
  assert.equal(trustedLinkKind('piyasapusula://auth/callback#access_token=abc&refresh_token=def&type=recovery'), null);
  assert.equal(trustedLinkKind('piyasapusula://auth/callback#access_token=abc&refresh_token=def&type=magiclink&token_type=mac'), null);
});

test('bybit speaks D for a daily candle', () => {
  assert.equal(bybitInterval['1d'], 'D');
  assert.equal(bybitInterval['4h'], '240');
  assert.equal(bybitInterval['1m'], '1');
});

test('walk forward splits the bars and refuses tiny samples', () => {
  const bars = Array.from({ length: 1000 }, (_, index) => index);
  const { train, test: holdout } = splitWalkForward(bars);
  assert.equal(train.length, 700);
  assert.equal(holdout.length, 300);
  assert.deepEqual(splitWalkForward(bars.slice(0, 99)), { train: [], test: [] });
});

test('an out-of-sample failure deflates a strong in-sample weight', () => {
  assert.equal(weightFromStats({ avgR: 0.2 }), 1.3);
  assert.equal(weightFromStats({ avgR: 0.2, testAvgR: 0.1, testCount: 20 }), 1.15);
  assert.equal(weightFromStats({ avgR: 0.5, testAvgR: -0.1, testCount: 20 }), 0.85);
  assert.equal(weightFromStats({ avgR: 0 }), 1);
  assert.equal(weightFromStats({ avgR: 5 }), 1.4);
  assert.equal(weightFromStats({ avgR: -5 }), 0.6);
  assert.equal(weightFromStats({}), null);
});

test('the equity curve reports the worst fall from a peak', () => {
  const { points, maxDrawdown } = equityCurve([{ result: 2 }, { result: -1 }, { result: -1 }, { result: 3 }]);
  assert.deepEqual(points, [2, 1, 0, 3]);
  assert.equal(maxDrawdown, 2);
  assert.deepEqual(equityCurve([]), { points: [], maxDrawdown: 0 });
});

test('small samples are marked and scans are ranked by risk', () => {
  assert.equal(sampleNote(0), 'Sinyal yok');
  assert.equal(sampleNote(12), 'Örneklem az');
  assert.equal(sampleNote(120), '');
  const ranked = rankScanRows([
    { id: 'a', count: 10, avgR: 1 },
    { id: 'b', count: 200, avgR: 0.4 },
  ]);
  assert.deepEqual(ranked.map((row) => row.id), ['b', 'a']);
});

test('every paused state has its own sentence', () => {
  for (const message of ['Akış bekleniyor', 'Canlı akış kesildi', 'Akış durakladı', 'Gösterge hazırlanıyor']) {
    assert.equal(typeof scoreWaitingNotes[message], 'string');
  }
});

test('costs are charged in R and shrink a win', () => {
  // 0,12 birim maliyet / 2 birim risk = 0,06R
  const cost = tradeCostR(100, 2, 0.0005, 0.0002);
  assert.ok(Math.abs(cost - 0.06) < 1e-9, `beklenen 0,06R, gelen ${cost}`);
  assert.equal(tradeCostR(100, 0), 0);
  assert.equal(tradeCostR(NaN, 2), 0);
});

test('the higher interval never loops for a daily chart', () => {
  assert.equal(higherInterval['5m'], '1h');
  assert.equal(higherInterval['1h'], '4h');
  assert.equal(higherInterval['1d'], '1d');
});

test('correlated symbols count as one observation', () => {
  assert.equal(marketGroupKey('BTCUSDT'), 'majors');
  assert.equal(marketGroupKey('XAUUSD'), 'metals');
  assert.equal(marketGroupKey('SOLUSDT'), 'alt');
  assert.equal(effectiveSample(600, 10), 120);
  assert.equal(effectiveSample(600, 1), 600);
  assert.equal(effectiveSample(0, 5), 0);
});

test('a setup that only works at one setting is flagged', () => {
  const stable = sensitivitySpread([0.3, 0.25, 0.31]);
  assert.equal(stable.stable, true);
  const fragile = sensitivitySpread([0.5, -0.2, 0.1]);
  assert.equal(fragile.stable, false);
  assert.equal(fragile.spread, 0.7);
  assert.equal(sensitivitySpread([0.3]), null);
});

test('the trend template passes on a steady advance and fails a decline', () => {
  const rise = Array.from({ length: 260 }, (_, index) => ({ close: 100 * 1.003 ** index, volume: 1000 }));
  const template = trendTemplate(rise);
  assert.equal(template.total, 7);
  assert.equal(template.passes, 7);
  assert.equal(template.checks.at(-1).pass, null, 'göreli güç ölçülmüyor olarak kalmalı');
  assert.equal(template.ma200Rising, true);

  const fall = Array.from({ length: 260 }, (_, index) => ({ close: 300 * 0.997 ** index, volume: 1000 }));
  const down = trendTemplate(fall);
  assert.ok(down.passes <= 1);
  assert.equal(trendTemplate(rise.slice(0, 40)), null);
});

test('the settings label takes its number from the shell', () => {
  assert.equal(versionLabel('1.1.0'), 'Sürüm 1.1.0 · Masaüstü piyasa terminali');
  assert.equal(versionLabel('  2.0.0-beta.1 '), 'Sürüm 2.0.0-beta.1 · Masaüstü piyasa terminali');
  assert.equal(versionLabel(''), 'Masaüstü piyasa terminali');
  assert.equal(versionLabel(undefined), 'Masaüstü piyasa terminali');
});

test('the trading calendar names real days', () => {
  assert.equal(bistHolidays['2026-10-29'], 'Cumhuriyet Bayramı');
  assert.equal(bistHolidays['2026-03-19'], undefined);
  assert.equal(bistHalfDays['2026-03-19'], 'Ramazan Bayramı arifesi');
});
