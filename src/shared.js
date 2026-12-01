/* Pure helpers shared by the window code and the tests: no DOM, no network, no
   localStorage. Anything here can be exercised with `npm test`. */

/* A run has to be complete and in range to count as a record, in both
   directions: a malformed row is neither written to the table nor merged into
   the learned weights, and stale junk is dropped when the store is read. */
export const backtestIntervalKeys = ['1m', '3m', '5m', '15m', '30m', '1h', '4h', '1d'];
export const backtestSymbolPattern = /^[A-Z0-9.^=_-]{1,32}$/;
export const backtestLimits = { trades: 100000, candles: 20000, avgR: 10, best: 40, systems: 20 };

export function isValidBacktestRecord(record) {
  if (!record || typeof record !== 'object') return false;
  if (typeof record.symbol !== 'string' || !backtestSymbolPattern.test(record.symbol)) return false;
  if (!backtestIntervalKeys.includes(record.interval)) return false;
  if (record.best !== null && record.best !== undefined) {
    if (typeof record.best !== 'string' || !record.best.length || record.best.length > backtestLimits.best) return false;
  }
  if (record.avgR !== null && record.avgR !== undefined) {
    if (!Number.isFinite(record.avgR) || Math.abs(record.avgR) > backtestLimits.avgR) return false;
  }
  if (!Number.isInteger(record.trades) || record.trades < 0 || record.trades > backtestLimits.trades) return false;
  if (!Number.isInteger(record.candles) || record.candles <= 0 || record.candles > backtestLimits.candles) return false;
  const systems = record.systems;
  if (!systems || typeof systems !== 'object' || Array.isArray(systems)) return false;
  const stats = Object.values(systems);
  if (stats.length > backtestLimits.systems) return false;
  for (const item of stats) {
    if (!item || typeof item !== 'object') return false;
    if (!Number.isInteger(item.count) || item.count < 0 || item.count > backtestLimits.trades) return false;
    if (!Number.isFinite(item.avgR) || Math.abs(item.avgR) > backtestLimits.avgR) return false;
    if (!Number.isFinite(item.winRate) || item.winRate < 0 || item.winRate > 100) return false;
  }
  return true;
}

/* Bybit names its candle sizes as numbers plus D/W/M; the app speaks the same
   interval keys everywhere else. */
export const bybitInterval = {
  '1m': '1',
  '3m': '3',
  '5m': '5',
  '15m': '15',
  '30m': '30',
  '1h': '60',
  '4h': '240',
  '1d': 'D',
};

/* A sign-in link comes back as …/#access_token=…&refresh_token=…, whether it
   was opened by the app itself or pasted from a browser bar. */
export const appLinkScheme = 'piyasapusula://';

export function sessionFromLink(input) {
  const text = String(input || '');
  const access = /[#?&]access_token=([^&\s#]+)/.exec(text);
  const refresh = /[#?&]refresh_token=([^&\s#]+)/.exec(text);
  if (!access || !refresh) return null;
  return {
    access_token: decodeURIComponent(access[1]),
    refresh_token: decodeURIComponent(refresh[1]),
    expires_in: Number(/[#?&]expires_in=(\d+)/.exec(text)?.[1]) || 3600,
  };
}

/* A deep link is only accepted in the shape this app hands out: its own scheme
   or a redirect address, a bearer link, and the magic-link/signup types.
   Anything else is ignored instead of being adopted as a session. */
export function trustedLinkKind(input) {
  const text = String(input || '');
  const tokens = sessionFromLink(text);
  if (!tokens) return null;
  const type = /[#?&]type=([^&\s#]+)/.exec(text)?.[1] || '';
  if (!['magiclink', 'signup', 'email', ''].includes(type)) return null;
  const tokenType = /[#?&]token_type=([^&\s#]+)/.exec(text)?.[1] || 'bearer';
  if (tokenType !== 'bearer') return null;
  if (text.startsWith(appLinkScheme)) return 'app';
  // A browser tab only ever holds this app on the local development address;
  // any other site carrying tokens is somebody else's session.
  if (/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(text) && type) return 'address';
  return null;
}

/* The signal panel stays empty in several different situations, so the list
   says what it is actually waiting for instead of the same sentence every time. */
export const scoreWaitingNotes = {
  'Akış bekleniyor': 'Canlı akışa bağlanılıyor…',
  'Canlı akış bekleniyor': 'Canlı akış bekleniyor…',
  'Canlı akış kesildi': 'Canlı akış kesildi; yeniden bağlanılıyor…',
  'Akış durakladı': 'Canlı akış güncellenmiyor; yeni mum bekleniyor.',
  'Gösterge hazırlanıyor': 'Göstergeler hazırlanıyor; birkaç mum daha gerekiyor.',
};

/* Learning on the same bars it is measured on always looks good, so the run is
   split: setups learn from the older part and are judged on the newer one. */
export function splitWalkForward(bars, share = 0.7) {
  if (!Array.isArray(bars) || bars.length < 100) return { train: [], test: [] };
  const cut = Math.floor(bars.length * share);
  return { train: bars.slice(0, cut), test: bars.slice(cut) };
}

/* A weight only moves away from 1 when the setup held up on the bars it never
   learned from; a strong result that failed out of sample is deflated. */
export function weightFromStats(stats, floor = 0.6, ceiling = 1.4) {
  if (!stats || !Number.isFinite(stats.avgR)) return null;
  const raw = 1 + stats.avgR * 1.5;
  let weight = raw;
  if (Number.isFinite(stats.testAvgR) && Number.isInteger(stats.testCount) && stats.testCount > 0) {
    const holdout = 1 + stats.testAvgR * 1.5;
    weight = stats.testAvgR > 0 ? Math.min(raw, holdout) : Math.min(1, raw) * 0.85;
  }
  return Math.round(Math.max(floor, Math.min(ceiling, weight)) * 100) / 100;
}

/* Running R after every trade and the deepest fall from a peak, both read from
   the trade list so the panel can show more than an average. */
export function equityCurve(trades) {
  const points = [];
  let total = 0;
  let peak = 0;
  let maxDrawdown = 0;
  for (const trade of trades || []) {
    total += Number(trade.result) || 0;
    peak = Math.max(peak, total);
    maxDrawdown = Math.max(maxDrawdown, peak - total);
    points.push(total);
  }
  return { points, maxDrawdown };
}

export function sampleNote(count, min = 30) {
  if (!count) return 'Sinyal yok';
  if (count < min) return 'Örneklem az';
  return '';
}

/* Borsa Istanbul closes on public holidays and half days before two of them.
   The list is written per year and has to be reviewed when the next one is
   published; Yahoo's own session flag still wins while live data is loaded. */
export const bistHolidays = {
  '2026-01-01': 'Yılbaşı',
  '2026-03-20': 'Ramazan Bayramı',
  '2026-03-23': 'Ramazan Bayramı',
  '2026-04-23': 'Ulusal Egemenlik ve Çocuk Bayramı',
  '2026-05-01': 'Emek ve Dayanışma Günü',
  '2026-05-19': 'Atatürk\'ü Anma, Gençlik ve Spor Bayramı',
  '2026-05-27': 'Kurban Bayramı',
  '2026-05-28': 'Kurban Bayramı',
  '2026-05-29': 'Kurban Bayramı',
  '2026-07-15': 'Demokrasi ve Millî Birlik Günü',
  '2026-08-30': 'Zafer Bayramı',
  '2026-10-29': 'Cumhuriyet Bayramı',
};

/* Half days end at 13:00 local time. */
export const bistHalfDays = {
  '2026-03-19': 'Ramazan Bayramı arifesi',
  '2026-05-26': 'Kurban Bayramı arifesi',
  '2026-10-28': 'Cumhuriyet Bayramı arifesi',
};

/* Every fill pays the exchange and the book: two commission legs plus a slip
   allowance, all expressed in R so it can be subtracted from a trade result. */
export function tradeCostR(entry, risk, feeRate = 0.0005, slipRate = 0.0002) {
  if (!Number.isFinite(entry) || !Number.isFinite(risk) || risk <= 0) return 0;
  return (entry * (feeRate * 2 + slipRate)) / risk;
}

/* The interval above the one on screen, used to keep a signal from fighting the
   bigger picture. 1d has no higher sibling and stays on itself. */
export const higherInterval = {
  '1m': '15m', '3m': '30m', '5m': '1h', '15m': '1h',
  '30m': '4h', '1h': '4h', '4h': '1d', '1d': '1d',
};

/* Symbols that move together are not separate evidence: BTC, ETH and the
   majors count as one observation, metals as another, the rest as their own. */
export function marketGroupKey(symbol) {
  const text = String(symbol || '').toUpperCase();
  if (['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'BTCUSD', 'ETHUSD'].includes(text)) return 'majors';
  if (/^X(AU|AG|PT|PD)/.test(text)) return 'metals';
  if (text.endsWith('.IS')) return 'bist';
  if (/^\^/.test(text)) return 'indices';
  return 'alt';
}

/* A scan of ten correlated symbols should not read as ten times the evidence. */
export function effectiveSample(count, symbols, independentPerGroup = 2) {
  if (!Number.isFinite(count) || count <= 0) return 0;
  if (!Number.isFinite(symbols) || symbols <= 0) return count;
  return Math.round(count * Math.min(1, independentPerGroup / symbols));
}

/* A setup that only works at one stop/target pair is luck; the spread of its
   average R across neighbouring settings says how much to trust it. */
export function sensitivitySpread(values) {
  const list = (values || []).filter((value) => Number.isFinite(value));
  if (list.length < 2) return null;
  const min = Math.min(...list);
  const max = Math.max(...list);
  return { min, max, spread: max - min, stable: min > 0 };
}

/* Minervini's eight-condition trend template, computed from daily bars. The
   relative-strength condition needs an index comparison the app does not fetch,
   so it is returned as unknown instead of being guessed. */
/* The window label under Ayarlar: the number is handed in by the shell, so the
   markup never carries a copy that can fall behind the build. */
export function versionLabel(version) {
  const value = typeof version === 'string' ? version.trim() : '';
  return value ? `Sürüm ${value} · Masaüstü piyasa terminali` : 'Masaüstü piyasa terminali';
}

export function trendTemplate(bars) {
  if (!Array.isArray(bars) || bars.length < 60) return null;
  const closes = bars.map((bar) => Number(bar.close)).filter(Number.isFinite);
  if (closes.length < 60) return null;
  const price = closes.at(-1);
  const average = (period, offset = 0) => {
    const end = closes.length - offset;
    if (end < period) return null;
    const slice = closes.slice(end - period, end);
    return slice.reduce((sum, value) => sum + value, 0) / period;
  };
  const ma50 = average(50);
  const ma150 = average(150);
  const ma200 = average(200);
  const ma200Before = average(200, 20);
  const year = closes.slice(-250);
  const high = Math.max(...year);
  const low = Math.min(...year);
  const volumeWindow = bars.slice(-21, -1).map((bar) => Number(bar.volume)).filter((value) => Number.isFinite(value) && value > 0);
  const volumeAverage = volumeWindow.length ? volumeWindow.reduce((sum, value) => sum + value, 0) / volumeWindow.length : null;
  const lastVolume = Number(bars.at(-1).volume);
  const volumeRatio = volumeAverage ? lastVolume / volumeAverage : null;

  const checks = [
    { rule: 'Fiyat 150 ve 200 günlük ortalamanın üzerinde', pass: Boolean(ma150 && ma200 && price > ma150 && price > ma200), value: `${price.toFixed(2)} / ${fmtOrDash(ma150)} / ${fmtOrDash(ma200)}` },
    { rule: '150 günlük ortalama 200 günlüğün üzerinde', pass: Boolean(ma150 && ma200 && ma150 > ma200), value: `${fmtOrDash(ma150)} / ${fmtOrDash(ma200)}` },
    { rule: '200 günlük ortalama en az bir aydır yükseliyor', pass: Boolean(ma200 && ma200Before && ma200 > ma200Before), value: `${fmtOrDash(ma200)} / ${fmtOrDash(ma200Before)}` },
    { rule: '50 günlük ortalama 150 ve 200 günlüğün üzerinde', pass: Boolean(ma50 && ma150 && ma200 && ma50 > ma150 && ma50 > ma200), value: `${fmtOrDash(ma50)} / ${fmtOrDash(ma150)} / ${fmtOrDash(ma200)}` },
    { rule: 'Fiyat 50 günlük ortalamanın üzerinde', pass: Boolean(ma50 && price > ma50), value: `${price.toFixed(2)} / ${fmtOrDash(ma50)}` },
    { rule: 'Fiyat 52 haftalık dibin en az %30 üzerinde', pass: low > 0 && (price - low) / low >= 0.3, value: `%${low > 0 ? (((price - low) / low) * 100).toFixed(1) : '—'}` },
    { rule: 'Fiyat 52 haftalık tepenin %25 yakınında', pass: high > 0 && (high - price) / high <= 0.25, value: `%${high > 0 ? (((high - price) / high) * 100).toFixed(1) : '—'}` },
    { rule: 'Göreli güç (endeks karşılaştırması)', pass: null, value: 'bu uygulamada ölçülmüyor' },
  ];
  return {
    price: Number(price.toFixed(6)),
    ma50: ma50 === null ? null : Number(ma50.toFixed(6)),
    ma150: ma150 === null ? null : Number(ma150.toFixed(6)),
    ma200: ma200 === null ? null : Number(ma200.toFixed(6)),
    ma200Rising: Boolean(ma200 && ma200Before && ma200 > ma200Before),
    volumeRatio: volumeRatio === null ? null : Number(volumeRatio.toFixed(2)),
    yearChangePercent: low > 0 ? Number((((price - year[0]) / year[0]) * 100).toFixed(1)) : null,
    checks,
    passes: checks.filter((check) => check.pass === true).length,
    total: checks.filter((check) => check.pass !== null).length,
    dailyBars: closes.length,
  };
}

function fmtOrDash(value) {
  return value === null || !Number.isFinite(value) ? '—' : value.toFixed(2);
}

/* A tapped-out watchlist scan is ranked by the same risk-adjusted rule the
   single-symbol table uses, so two symbols cannot be compared by raw totals. */
export function rankScanRows(rows) {
  return (rows || [])
    .map((row) => ({ ...row, score: row.avgR * Math.min(1, row.count / 30) }))
    .sort((a, b) => b.score - a.score);
}
