import './styles.css';
import { check } from '@tauri-apps/plugin-updater';
import {
  appLinkScheme,
  bistHalfDays,
  bistHolidays,
  bybitInterval,
  effectiveSample,
  equityCurve,
  higherInterval,
  isValidBacktestRecord,
  marketGroupKey,
  rankScanRows,
  sampleNote,
  scoreWaitingNotes,
  sensitivitySpread,
  sessionFromLink,
  splitWalkForward,
  tradeCostR,
  trendTemplate,
  trustedLinkKind,
  versionLabel,
  weightFromStats,
} from './shared.js';
import { relaunch } from '@tauri-apps/plugin-process';
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  createChart,
} from 'lightweight-charts';

const invoke = window.__TAURI__?.core?.invoke;
const MAX_BARS = 720;
const LIVE_TIMEOUT_MS = 60_000;
const FALLBACK_AI_MODELS = [
  'mistral-small-2603', 'gpt-5.4-mini', 'gpt-6-luna', 'gpt-oss-120b', 'claude-haiku-5-5', 'gemma4-31b',
  'qwen3.5-omni-plus', 'qwen3.5-plus', 'qwen3.6-plus', 'qwen3.7-max', 'qwen3.7-plus',
  'qwen3.8-max', 'qwen3.8-omni-flash', 'qwen4-max',
];

const markets = [
  { symbol: 'BTCUSDT', name: 'Bitcoin', icon: '₿', group: 'crypto', sources: ['bybit', 'binance'], quote: 'USDT' },
  { symbol: 'ETHUSDT', name: 'Ethereum', icon: 'Ξ', group: 'crypto', sources: ['bybit', 'binance'], quote: 'USDT' },
  { symbol: 'SOLUSDT', name: 'Solana', icon: 'So', group: 'crypto', sources: ['bybit', 'binance'], quote: 'USDT' },
  { symbol: 'XRPUSDT', name: 'XRP', icon: 'X', group: 'crypto', sources: ['bybit', 'binance'], quote: 'USDT' },
  { symbol: 'BNBUSDT', name: 'BNB', icon: 'B', group: 'crypto', sources: ['bybit', 'binance'], quote: 'USDT' },
  { symbol: 'DOGEUSDT', name: 'Dogecoin', icon: 'Ð', group: 'crypto', sources: ['bybit', 'binance'], quote: 'USDT' },
  { symbol: 'ADAUSDT', name: 'Cardano', icon: 'A', group: 'crypto', sources: ['bybit', 'binance'], quote: 'USDT' },
  { symbol: 'AVAXUSDT', name: 'Avalanche', icon: 'Av', group: 'crypto', sources: ['bybit', 'binance'], quote: 'USDT' },
  { symbol: 'LINKUSDT', name: 'Chainlink', icon: 'L', group: 'crypto', sources: ['bybit', 'binance'], quote: 'USDT' },
  { symbol: 'TONUSDT', name: 'Toncoin', icon: 'T', group: 'crypto', sources: ['bybit', 'binance'], quote: 'USDT' },
  { symbol: 'XAUUSD', name: 'Altın · spot ons', icon: 'Au', group: 'metals', sources: ['tv'], quote: 'USD', category: 'Spot', tvSymbol: 'OANDA:XAUUSD', chartSymbol: 'XAUTUSDT' },
  { symbol: 'XAUUSDT', name: 'Altın · Bybit perp', icon: 'Au', group: 'metals', sources: ['bybit'], quote: 'USDT', category: 'Maden' },
  { symbol: 'XAGUSDT', name: 'Gümüş · ons', icon: 'Ag', group: 'metals', sources: ['bybit'], quote: 'USDT', category: 'Maden' },
  { symbol: '^NDX', name: 'Nasdaq 100 · US100', icon: 'N100', group: 'indices', sources: ['yahoo'], quote: 'USD', calendar: 'us' },
  { symbol: '^GSPC', name: 'S&P 500 · US500', icon: 'SPX', group: 'indices', sources: ['yahoo'], quote: 'USD', calendar: 'us' },
  { symbol: '^DJI', name: 'Dow Jones · US30', icon: 'DJ30', group: 'indices', sources: ['yahoo'], quote: 'USD', calendar: 'us' },
  { symbol: '^IXIC', name: 'Nasdaq Composite', icon: 'IXIC', group: 'indices', sources: ['yahoo'], quote: 'USD', calendar: 'us' },
  { symbol: '^RUT', name: 'Russell 2000', icon: 'RUT', group: 'indices', sources: ['yahoo'], quote: 'USD', calendar: 'us' },
  { symbol: '^FTSE', name: 'FTSE 100 · UK100', icon: 'UK100', group: 'indices', sources: ['yahoo'], quote: 'GBP', calendar: 'uk' },
  { symbol: '^GDAXI', name: 'DAX 40 · GER40', icon: 'DAX', group: 'indices', sources: ['yahoo'], quote: 'EUR', calendar: 'de' },
  { symbol: '^N225', name: 'Nikkei 225 · JP225', icon: 'JP225', group: 'indices', sources: ['yahoo'], quote: 'JPY', calendar: 'jp' },
  { symbol: '^HSI', name: 'Hang Seng · HK50', icon: 'HK50', group: 'indices', sources: ['yahoo'], quote: 'HKD', calendar: 'hk' },
  { symbol: 'THYAO.IS', name: 'Türk Hava Yolları', icon: 'TH', group: 'bist', sources: ['yahoo'], quote: 'TRY', category: 'BIST', calendar: 'bist' },
  { symbol: 'ASELS.IS', name: 'Aselsan', icon: 'AS', group: 'bist', sources: ['yahoo'], quote: 'TRY', category: 'BIST', calendar: 'bist' },
  { symbol: 'GARAN.IS', name: 'Garanti BBVA', icon: 'GB', group: 'bist', sources: ['yahoo'], quote: 'TRY', category: 'BIST', calendar: 'bist' },
  { symbol: 'BIMAS.IS', name: 'BİM Mağazalar', icon: 'BM', group: 'bist', sources: ['yahoo'], quote: 'TRY', category: 'BIST', calendar: 'bist' },
  { symbol: 'TUPRS.IS', name: 'Tüpraş', icon: 'TP', group: 'bist', sources: ['yahoo'], quote: 'TRY', category: 'BIST', calendar: 'bist' },
];

const intervals = ['1m', '3m', '5m', '15m', '30m', '1h', '4h'];
const intervalLabels = { '1m': '1 dk', '3m': '3 dk', '5m': '5 dk', '15m': '15 dk', '30m': '30 dk', '1h': '1 sa', '4h': '4 sa', '1d': '1 gün' };
const groupNames = { crypto: 'Kripto', metals: 'Madenler', indices: 'Endeksler · gecikmeli', bist: 'BIST · gecikmeli' };
const sourceNames = { bybit: 'Bybit · lineer', binance: 'Binance · spot', yahoo: 'Yahoo Finance · gecikmeli', tv: 'TradingView · spot' };

const pricePrecision = {
  BTCUSDT: 2, ETHUSDT: 2, BNBUSDT: 2, SOLUSDT: 4, XRPUSDT: 4,
  ADAUSDT: 4, DOGEUSDT: 5, AVAXUSDT: 2, LINKUSDT: 2, TONUSDT: 2,
  XAUUSD: 3, XAUUSDT: 2, XAGUSDT: 3,
};

function getPrecision(symbol) {
  return pricePrecision[symbol] ?? (symbol.endsWith('USDT') || symbol.endsWith('USDC') || symbol.endsWith('FDUSD') ? 4 : 2);
}

// Extra words people type into a ticker box: the English metal names and the
// index nicknames TradingView users already know.
const marketKeywords = {
  XAUUSD: 'gold altın altin ons xau',
  XAUUSDT: 'gold altın altin perp vadeli',
  XAGUSDT: 'silver gümüş gumus xag',
  '^NDX': 'us100 nasdaq100 nasdaq',
  '^GSPC': 'us500 sp500 spx sp',
  '^DJI': 'us30 dow jones',
  '^IXIC': 'nasdaq composite',
  '^RUT': 'russell2000 russell',
  '^FTSE': 'uk100 ftse',
  '^GDAXI': 'ger40 dax',
  '^N225': 'jp225 nikkei',
  '^HSI': 'hk50 hang seng',
};

const marketAliases = {
  US100: '^NDX', NAS100: '^NDX', NASDAQ100: '^NDX',
  US500: '^GSPC', SP500: '^GSPC', SPX500: '^GSPC', SPX: '^GSPC',
  US30: '^DJI', DJ30: '^DJI', DOW30: '^DJI',
  NASDAQ: '^IXIC', RUSSELL2000: '^RUT',
  UK100: '^FTSE', FTSE100: '^FTSE', GER40: '^GDAXI', DAX40: '^GDAXI',
  JP225: '^N225', NIKKEI225: '^N225', HK50: '^HSI', HANGSENG: '^HSI',
};

const state = {
  symbol: 'XAUUSD',
  source: 'tv',
  interval: '1m',
  group: 'all',
  method: 'technical',
  horizon: 'intraday',
  candles: [],
  live: false,
  currentBar: null,
  requestId: 0,
  reconnectTimer: null,
  heartbeatTimer: null,
  staleTimer: null,
  yahooRefreshTimer: null,
  marketOpen: null,
  socket: null,
  socketEndpointIndex: 0,
  retryCount: 0,
  lastTradePrice: null,
  aiReady: false,
  aiKeyStored: false,
  aiModels: [],
  aiBusy: false,
  backtestBusy: false,
  pendingUpdate: null,
  lastAnalysis: null,
  prices: new Map(),
  spotQuote: null,
  spotQuoteTimer: null,
  socketSymbol: null,
  liveTimeoutMs: LIVE_TIMEOUT_MS,
  yahooRefreshMs: 60_000,
  preferredCryptoSource: 'bybit',
  theme: 'ocean',
  candleScheme: 'theme',
};

const ui = {
  list: document.querySelector('#market-list'),
  search: document.querySelector('#instrument-search'),
  status: document.querySelector('#market-status'),
  statusText: document.querySelector('#market-status-text'),
  session: document.querySelector('#market-session'),
  symbol: document.querySelector('#instrument-symbol'),
  name: document.querySelector('#instrument-name'),
  icon: document.querySelector('#instrument-icon'),
  tag: document.querySelector('#instrument-tag'),
  category: document.querySelector('#market-category-label'),
  price: document.querySelector('#last-price'),
  quoteUnit: document.querySelector('#quote-unit'),
  change: document.querySelector('#price-change'),
  source: document.querySelector('#source-select'),
  sourceWrap: document.querySelector('.source-select-wrap'),
  sourceLabel: document.querySelector('#source-label'),
  update: document.querySelector('#last-update'),
  empty: document.querySelector('#chart-empty'),
  chartFootnote: document.querySelector('#chart-footnote'),
  chartPriceMeta: document.querySelector('#chart-price-meta'),
  rsi: document.querySelector('#rsi-value'),
  rsiState: document.querySelector('#rsi-state'),
  macd: document.querySelector('#macd-value'),
  macdState: document.querySelector('#macd-state'),
  ema: document.querySelector('#ema-value'),
  emaState: document.querySelector('#ema-state'),
  vwap: document.querySelector('#vwap-value'),
  vwapState: document.querySelector('#vwap-state'),
  volumeRatio: document.querySelector('#volume-ratio'),
  volumeState: document.querySelector('#volume-state'),
  scoreNumber: document.querySelector('#score-number'),
  scoreDirection: document.querySelector('#score-direction'),
  scoreFill: document.querySelector('#score-meter-fill'),
  scoreExplanation: document.querySelector('#score-explanation'),
  confluences: document.querySelector('#confluence-list'),
  horizon: document.querySelector('#horizon-select'),
  model: document.querySelector('#ai-model'),
  runAi: document.querySelector('#run-ai'),
  aiResponse: document.querySelector('#ai-response'),
  settings: document.querySelector('#settings-dialog'),
  apiKey: document.querySelector('#api-key'),
  keyState: document.querySelector('#key-state'),
  settingsState: document.querySelector('#settings-state'),
  updateButton: document.querySelector('#check-updates'),
  testAi: document.querySelector('#test-ai-connection'),
  updateDialog: document.querySelector('#update-dialog'),
  updateMessage: document.querySelector('#update-message'),
  updateVersion: document.querySelector('#update-version'),
  updateNotes: document.querySelector('#update-notes'),
  installUpdate: document.querySelector('#install-update'),
};

const chart = createChart(document.querySelector('#price-chart'), {
  autoSize: true,
  layout: {
    background: { type: ColorType.Solid, color: '#151d21' },
    textColor: '#82908a',
    fontFamily: 'Segoe UI Variable Text, Segoe UI, sans-serif',
    fontSize: 10,
    attributionLogo: true,
  },
  grid: {
    vertLines: { color: '#202a2e', style: 0 },
    horzLines: { color: '#202a2e', style: 0 },
  },
  crosshair: {
    mode: CrosshairMode.Magnet,
    vertLine: { color: '#52615b', width: 1, style: 2, labelBackgroundColor: '#35453f' },
    horzLine: { color: '#52615b', width: 1, style: 2, labelBackgroundColor: '#35453f' },
  },
  rightPriceScale: { borderColor: '#2a353a', scaleMargins: { top: .08, bottom: .2 } },
  timeScale: { borderColor: '#2a353a', timeVisible: true, secondsVisible: false, rightOffset: 5, barSpacing: 8 },
  localization: { locale: 'tr-TR' },
});

const candleSeries = chart.addSeries(CandlestickSeries, {
  upColor: '#35b58a', downColor: '#db7169', borderVisible: false,
  wickUpColor: '#35b58a', wickDownColor: '#db7169',
  priceLineColor: '#a3b3aa', lastValueVisible: true,
});
const volumeSeries = chart.addSeries(HistogramSeries, {
  priceScaleId: 'volume',
  priceFormat: { type: 'volume' },
  lastValueVisible: false,
  priceLineVisible: false,
});
chart.priceScale('volume').applyOptions({ scaleMargins: { top: .84, bottom: 0 }, visible: false, borderVisible: false });
const emaFastSeries = chart.addSeries(LineSeries, { color: '#d4ae69', lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
const emaSlowSeries = chart.addSeries(LineSeries, { color: '#8d9dba', lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });

function selectedMarket() {
  return markets.find((item) => item.symbol === state.symbol);
}

function fmt(value, digits = 2) {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('tr-TR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
}

function fmtCompact(value) {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('tr-TR', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

function escapeSymbol(value) {
  return String(value).trim().toUpperCase().replace(/[^A-Z0-9.^=-]/g, '');
}

function setStatus(mode, text) {
  ui.status.className = `market-status ${mode}`;
  ui.statusText.textContent = text;
}

function scheduledMarketOpen(calendar, now = new Date()) {
  const schedule = {
    bist: { zone: 'Europe/Istanbul', open: 10 * 60, close: 18 * 60 },
    us: { zone: 'America/New_York', open: 9 * 60 + 30, close: 16 * 60 },
    uk: { zone: 'Europe/London', open: 8 * 60, close: 16 * 60 + 30 },
    de: { zone: 'Europe/Berlin', open: 9 * 60, close: 17 * 60 + 30 },
  }[calendar];
  if (calendar === 'jp' || calendar === 'hk') {
    const zone = calendar === 'jp' ? 'Asia/Tokyo' : 'Asia/Hong_Kong';
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    if (['Sat', 'Sun'].includes(values.weekday)) return false;
    const minute = Number(values.hour) * 60 + Number(values.minute);
    const sessions = calendar === 'jp' ? [[540, 690], [750, 930]] : [[570, 720], [780, 960]];
    return sessions.some(([open, close]) => minute >= open && minute < close);
  }
  if (!schedule) return false;
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: schedule.zone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  if (['Sat', 'Sun'].includes(values.weekday)) return false;
  const minute = Number(values.hour) * 60 + Number(values.minute);
  // Borsa Istanbul also closes on public holidays and stops at 13:00 on the
  // eves of two religious holidays; the calendar below is checked per day.
  if (calendar === 'bist') {
    const dateKey = new Intl.DateTimeFormat('en-CA', {
      timeZone: schedule.zone, year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(now);
    if (bistHolidays[dateKey]) return false;
    if (bistHalfDays[dateKey]) return minute >= schedule.open && minute < 13 * 60;
  }
  return minute >= schedule.open && minute < schedule.close;
}

function getCryptoSession(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const hour = Number(values.hour);
  const minute = Number(values.minute);
  const totalMinutes = hour * 60 + minute;

  const sessions = [
    { name: 'Asya', start: 0, end: 8 * 60, color: 'var(--amber)' },
    { name: 'Avrupa', start: 8 * 60, end: 16 * 60, color: 'var(--green)' },
    { name: 'ABD', start: 13 * 60, end: 21 * 60, color: 'var(--green)' },
    { name: 'Asya (sonraki)', start: 21 * 60, end: 24 * 60, color: 'var(--amber)' },
  ];

  let current = null;
  let next = null;
  for (const session of sessions) {
    if (totalMinutes >= session.start && totalMinutes < session.end) {
      current = session;
    } else if (totalMinutes < session.start && !next) {
      next = session;
    }
  }
  if (!current) current = sessions[0];
  if (!next) next = sessions[0];

  const nextStartMinutes = next.start;
  const minutesUntilNext = (nextStartMinutes - totalMinutes + 1440) % 1440;
  const nextHours = Math.floor(minutesUntilNext / 60);
  const nextMins = minutesUntilNext % 60;

  return {
    current: current.name,
    next: next.name,
    nextIn: minutesUntilNext > 0 ? `${nextHours}sa ${nextMins}dk` : 'şimdi',
    isActive: ['Avrupa', 'ABD'].includes(current.name),
  };
}

function renderMarketSession(market, reportedOpen = state.marketOpen) {
  if (!market || !ui.session) return;
  if (market.tvSymbol) {
    const open = goldSpotOpen();
    ui.session.className = `market-session ${open ? 'open' : 'closed'}`;
    ui.session.lastElementChild.textContent = open ? 'Spot açık' : 'Spot kapalı';
    ui.session.title = 'Spot altın Pazar 22:00 ile Cuma 21:00 UTC arasında işlem görür.';
    return;
  }
  if (market.group === 'crypto' || market.group === 'metals') {
    const session = getCryptoSession();
    ui.session.className = 'market-session open';
    const activeText = session.isActive ? ' · Yüksek likidite' : ' · Düşük likidite';
    ui.session.lastElementChild.textContent = `Piyasa açık · ${session.current} seansı${activeText}`;
    ui.session.title = `Kripto/Emtia 7/24 işlem görür. Şu anki seans: ${session.current}. Sonraki: ${session.next} (${session.nextIn}). UTC bazlı.`;
    return;
  }
  const isOpen = reportedOpen ?? scheduledMarketOpen(market.calendar);
  ui.session.className = `market-session ${isOpen ? 'open' : 'closed'}`;
  ui.session.lastElementChild.textContent = isOpen ? 'Piyasa açık' : 'Piyasa kapalı';
  ui.session.title = reportedOpen == null
    ? 'Saat aralığına göre tahmini durum; borsa tatilleri canlı takvimden doğrulanmadı.'
    : `Yahoo Finance seans bilgisi · ${isOpen ? 'açık' : 'kapalı'}`;
}

function setScoreWaiting(message) {
  ui.scoreNumber.textContent = '—';
  ui.scoreDirection.className = 'score-direction waiting';
  ui.scoreDirection.textContent = message;
  ui.scoreFill.style.width = '0%';
  ui.scoreFill.className = '';
  const delayedMarket = ['bist', 'indices'].includes(selectedMarket()?.group);
  ui.scoreExplanation.textContent = delayedMarket
    ? 'Borsa verisi sağlayıcı gecikmelidir; gerçek zamanlı işlem puanı kapalı.'
    : 'Puan yalnızca bağlı canlı akışta üretilir.';
  ui.confluences.replaceChildren();
  const empty = document.createElement('div');
  empty.className = 'confluence-empty';
  empty.textContent = delayedMarket
    ? 'Gecikmeli kaynakta canlı sinyal üretilmiyor.'
    : scoreWaitingNotes[message] || 'Canlı mum bekleniyor.';
  ui.confluences.append(empty);
  ui.runAi.disabled = true;
  state.lastAnalysis = null;
}

function stopSocket() {
  clearTimeout(state.reconnectTimer);
  clearInterval(state.heartbeatTimer);
  clearInterval(state.staleTimer);
  clearInterval(state.yahooRefreshTimer);
  clearInterval(state.spotQuoteTimer);
  state.reconnectTimer = null;
  state.heartbeatTimer = null;
  state.staleTimer = null;
  state.yahooRefreshTimer = null;
  state.spotQuoteTimer = null;
  if (state.socket) {
    state.socket.onopen = null;
    state.socket.onmessage = null;
    state.socket.onerror = null;
    state.socket.onclose = null;
    try { state.socket.close(); } catch { /* A closed socket needs no work. */ }
    state.socket = null;
  }
}

function clearDisplay() {
  state.live = false;
  state.currentBar = null;
  state.marketOpen = null;
  state.candles = [];
  state.lastAnalysis = null;
  state.lastTradePrice = null;
  ui.price.textContent = '—';
  ui.change.textContent = 'Canlı fiyat bekleniyor';
  ui.change.className = 'price-change flat';
  renderMarketSession(selectedMarket());
  ui.update.textContent = 'Canlı fiyat bekleniyor';
  ui.chartPriceMeta.textContent = 'O —   Y —   D —   K —';
  ui.rsi.textContent = '—'; ui.rsiState.textContent = 'Akış bekleniyor';
  ui.macd.textContent = '—'; ui.macdState.textContent = 'Akış bekleniyor';
  ui.ema.textContent = '—'; ui.emaState.textContent = 'Akış bekleniyor';
  ui.vwap.textContent = '—'; ui.vwapState.textContent = 'Gün içi';
  ui.volumeRatio.textContent = '—'; ui.volumeState.textContent = '20 mum ortalaması';
  candleSeries.setData([]); volumeSeries.setData([]); emaFastSeries.setData([]); emaSlowSeries.setData([]);
  ui.empty.classList.remove('hidden');
  setScoreWaiting('Akış bekleniyor');
}

function renderInstrument(market) {
  ui.symbol.textContent = market.symbol;
  ui.name.textContent = market.name;
  ui.icon.textContent = market.icon;
  ui.tag.textContent = market.category || (market.group === 'crypto' ? 'Kripto' : market.group === 'metals' ? 'Maden' : market.group === 'indices' ? 'Endeks' : 'BIST');
  ui.category.textContent = groupNames[market.group] || 'Canlı piyasa';
  ui.quoteUnit.textContent = market.quote;
  const isYahoo = market.group === 'bist' || market.group === 'indices';
  const isSpot = Boolean(market.tvSymbol);
  ui.sourceWrap.hidden = market.group !== 'crypto';
  if (isYahoo) {
    ui.sourceLabel.textContent = 'Yahoo Finance · gecikmeli';
  } else if (isSpot) {
    ui.sourceLabel.textContent = `TradingView · ${market.tvSymbol}`;
  } else if (market.group === 'metals') {
    ui.sourceLabel.textContent = 'Bybit · lineer emtia';
  } else {
    ui.sourceLabel.textContent = sourceNames[state.source];
  }
  ui.source.value = state.source === 'binance' ? 'binance' : 'bybit';
  ui.source.disabled = market.sources.length < 2;
  ui.horizon.value = state.horizon;
  document.querySelector('#analysis-window').textContent = `${intervalLabels[state.interval]} mumlar`;

  let noteText = '';
  if (market.group === 'bist') {
    noteText = 'BIST mumları Yahoo Finance üzerinden gecikmeli alınır; gerçek zamanlı puan ve AI analizi kapalıdır.';
  } else if (market.group === 'indices') {
    noteText = 'Endeks mumları Yahoo Finance üzerinden gecikmeli alınır; bu kaynakta canlı sinyal ve AI analizi kapalıdır.';
  } else if (isSpot) {
    noteText = 'Fiyat TradingView XAU/USD spot kotasyonudur. Grafik 7/24 işlem gören XAUT/USDT altın tokenıdır; spot kapalıyken aralarında birkaç dolar fark olabilir.';
  } else if (market.group === 'metals') {
    noteText = 'Altın ve gümüş fiyatı Bybit lineer emtia sözleşmesidir; spot XAU/USD kotasyonu değildir.';
  } else {
    noteText = state.source === 'bybit'
      ? 'Fiyat Bybit USDT lineer sözleşmesinden gelir; spot kotasyonundan farklı olabilir.'
      : 'Fiyat Binance Spot akışından gelir; yalnızca seçili sembolün gün içi verisi kullanılır.';
  }
  if (market.custom) {
    noteText += ' (Özel sembol)';
  }
  document.querySelector('#market-note').textContent = noteText;

  document.querySelectorAll('[data-interval]').forEach((button) => {
    button.hidden = isYahoo
      ? ['3m', '4h'].includes(button.dataset.interval)
      : button.dataset.interval === '1d';
    button.classList.toggle('active', button.dataset.interval === state.interval);
    button.disabled = false;
  });
  ui.chartFootnote.textContent = isYahoo ? `Yahoo · gecikmeli · ${intervalLabels[state.interval]}` : `Gün içi · ${intervalLabels[state.interval]}`;
  renderMarketSession(market);
  renderMarketList();
  renderBacktestMemory();
}

function marketVenue(market) {
  if (market.tvSymbol) return 'TradingView';
  if (market.group === 'bist' || market.group === 'indices') return 'Yahoo';
  if (market.group === 'metals') return 'Bybit';
  return state.preferredCryptoSource === 'binance' ? 'Binance' : 'Bybit';
}

function marketChipLabel(market) {
  if (market.custom) return 'Özel';
  if (market.tvSymbol) return 'Spot';
  return { crypto: 'Kripto', metals: 'Emtia', indices: 'Endeks', bist: 'BIST' }[market.group] || 'Piyasa';
}

// Exact symbol first, then prefix matches, then anything that contains the text,
// so a search for "eth" leads with ETHUSDT instead of an alphabetical list.
function searchRank(market, query) {
  const symbol = market.symbol.replace('.IS', '').toLocaleLowerCase('tr-TR');
  const name = market.name.toLocaleLowerCase('tr-TR');
  const keywords = (marketKeywords[market.symbol] || '').toLocaleLowerCase('tr-TR');
  if (symbol === query) return 0;
  if (symbol.startsWith(query)) return 1;
  if (name.startsWith(query) || keywords.startsWith(query)) return 2;
  if (symbol.includes(query)) return 3;
  if (keywords.includes(query)) return 4;
  if (name.includes(query)) return 5;
  return Number.POSITIVE_INFINITY;
}

function buildMarketRow(market, flat) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `market-item${state.symbol === market.symbol ? ' active' : ''}`;

  const icon = document.createElement('span');
  icon.className = 'market-symbol-icon';
  icon.textContent = market.icon;

  const copy = document.createElement('span');
  copy.className = 'market-item-copy';
  const symbol = document.createElement('strong');
  symbol.textContent = market.symbol.replace('.IS', '');
  const sub = document.createElement('span');
  sub.className = 'market-item-sub';
  const name = document.createElement('small');
  name.textContent = market.name;
  sub.append(name);
  if (flat) {
    const chip = document.createElement('span');
    chip.className = 'market-chip';
    chip.textContent = marketChipLabel(market);
    sub.append(chip);
  }
  copy.append(symbol, sub);

  const trailing = document.createElement('span');
  if (flat) {
    trailing.className = 'market-item-venue';
    trailing.textContent = marketVenue(market);
  } else {
    trailing.className = 'market-item-price';
    const cached = state.prices.get(market.symbol);
    trailing.textContent = cached
      ? fmt(cached.close, getPrecision(market.symbol))
      : market.group === 'bist' ? 'Gecik.' : '—';
    if (cached?.change > 0) trailing.classList.add('up');
    if (cached?.change < 0) trailing.classList.add('down');
  }

  button.append(icon, copy, trailing);
  button.addEventListener('click', () => {
    if (ui.search.value.trim()) {
      ui.search.value = '';
      showSearchError('');
    }
    selectMarket(market);
  });
  return button;
}

function renderMarketList() {
  const query = ui.search.value.trim().toLocaleLowerCase('tr-TR');
  const inGroup = (market) => state.group === 'all' || market.group === state.group;
  ui.list.replaceChildren();

  if (query) {
    const results = markets
      .filter(inGroup)
      .map((market) => ({ market, rank: searchRank(market, query) }))
      .filter((hit) => Number.isFinite(hit.rank))
      .sort((a, b) => a.rank - b.rank)
      .map((hit) => hit.market);
    if (!results.length) {
      const empty = document.createElement('p');
      empty.className = 'market-empty';
      empty.textContent = `"${ui.search.value.trim()}" için sonuç yok. BTCUSDT, XAUUSD, THYAO.IS veya ^NDX dene.`;
      ui.list.append(empty);
      return;
    }
    const section = document.createElement('section');
    section.className = 'market-group market-results';
    for (const market of results) section.append(buildMarketRow(market, true));
    ui.list.append(section);
    return;
  }

  // A watchlist, not a catalogue: two rows per group fits every group on screen
  // without scrolling, and the search box reaches the rest.
  for (const group of ['crypto', 'metals', 'indices', 'bist']) {
    let entries = markets.filter((market) => market.group === group && inGroup(market));
    if (!entries.length) continue;
    if (entries.length > 2) {
      const active = entries.find((market) => market.symbol === state.symbol);
      entries = entries.slice(0, 2);
      if (active && !entries.includes(active)) entries[1] = active;
    }
    const section = document.createElement('section');
    section.className = 'market-group';
    const heading = document.createElement('div');
    heading.className = 'market-group-title';
    const title = document.createElement('span'); title.textContent = groupNames[group];
    const source = document.createElement('span'); source.className = 'group-source';
    source.textContent = group === 'bist' || group === 'indices' ? 'Yahoo' : group === 'metals' ? 'Spot · Bybit' : 'Canlı';
    heading.append(title, source);
    section.append(heading);
    for (const market of entries) section.append(buildMarketRow(market, false));
    ui.list.append(section);
  }
}

async function selectMarket(market) {
  if (market.group === 'crypto') state.source = state.preferredCryptoSource;
  else if (!market.sources.includes(state.source)) state.source = market.sources[0];
  if (market.group === 'bist' || market.group === 'indices') state.source = 'yahoo';
  state.symbol = market.symbol;
  if ((market.group === 'bist' || market.group === 'indices') && ['3m', '4h'].includes(state.interval)) state.interval = '5m';
  else if (market.group !== 'bist' && market.group !== 'indices' && state.interval === '1d') state.interval = '1m';
  await loadMarket();
}

async function loadMarket() {
  const market = selectedMarket();
  if (!market) return;
  stopSocket();
  const requestId = ++state.requestId;
  state.live = false;
  state.retryCount = 0;
  state.socketEndpointIndex = 0;
  state.currentBar = null;
  state.socketSymbol = state.symbol;
  renderInstrument(market);
  clearDisplay();
  void refreshHigherTrend(market, requestId);
  setStatus('stale', 'Bağlanıyor');

  if (state.source === 'tv') {
    await loadSpotMarket(market, requestId);
    return;
  }

  if (!invoke) {
    setStatus('error', 'Masaüstü uygulaması gerekli');
    ui.empty.querySelector('strong').textContent = 'Fiyat için masaüstü uygulaması gerekli';
    ui.empty.querySelector('span:last-child').textContent = 'Borsa akışı Tauri arka ucu üzerinden alınır.';
    return;
  }

  if (state.source === 'yahoo') {
    await loadYahooMarket(market, requestId);
    return;
  }

  try {
    const candles = await invoke('fetch_intraday_candles', {
      source: state.source,
      symbol: escapeSymbol(state.symbol),
      interval: state.interval,
    });
    if (requestId !== state.requestId) return;
    state.candles = candles.map(normalizeCandle).filter((bar) => Number.isFinite(bar.time));
    if (!state.candles.length) throw new Error('Gün içi mum verisi boş döndü.');
    paintInitialBars();
    ui.empty.classList.add('hidden');
    ui.chartFootnote.textContent = `Son ${state.candles.length} gün içi mum · canlı akış bağlanıyor`;
    connectSocket(requestId);
  } catch (error) {
    if (requestId !== state.requestId) return;
    setStatus('error', 'Mum verisi alınamadı');
    ui.empty.querySelector('strong').textContent = 'Piyasa verisi alınamadı';
    ui.empty.querySelector('span:last-child').textContent = String(error || 'Kaynak veya sembol yanıt vermedi.');
    ui.chartFootnote.textContent = 'Akış için yeniden bağlan';
  }
}

function normalizeCandle(bar) {
  return {
    time: Number(bar.time),
    open: Number(bar.open),
    high: Number(bar.high),
    low: Number(bar.low),
    close: Number(bar.close),
    volume: Number(bar.volume || 0),
  };
}

async function loadYahooMarket(market, requestId) {
  try {
    await refreshYahooMarketData(market, requestId, true);
    if (requestId !== state.requestId) return;
    state.yahooRefreshTimer = window.setInterval(() => {
      void refreshYahooMarketData(market, requestId, false);
    }, state.yahooRefreshMs);
  } catch (error) {
    if (requestId !== state.requestId) return;
    state.marketOpen = null;
    renderMarketSession(market, null);
    setStatus('error', 'Yahoo verisi alınamadı');
    ui.empty.querySelector('strong').textContent = 'Piyasa verisi alınamadı';
    ui.empty.querySelector('span:last-child').textContent = String(error || 'Yahoo Finance bu sembole mum döndürmedi.');
    ui.chartFootnote.textContent = 'Sembolü veya veri sağlayıcısını kontrol edin';
  }
}

async function refreshYahooMarketData(market, requestId, initial) {
  try {
    const snapshot = await invoke('fetch_yahoo_intraday', {
      symbol: escapeSymbol(state.symbol),
      interval: state.interval,
    });
    if (requestId !== state.requestId) return;
    const candles = snapshot.candles.map(normalizeCandle).filter((bar) => Number.isFinite(bar.time));
    if (!candles.length) throw new Error('Gecikmeli veri boş döndü.');
    state.candles = candles;
    state.currentBar = candles.at(-1);
    state.live = false;
    state.marketOpen = snapshot.marketOpen;
    candleSeries.setData(candles);
    volumeSeries.setData(candles.map((bar) => ({ time: bar.time, value: bar.volume, color: bar.close >= bar.open ? 'rgba(72,200,154,.30)' : 'rgba(238,117,109,.30)' })));
    const indicators = computeIndicators(candles);
    emaFastSeries.setData(indicators.ema9);
    emaSlowSeries.setData(indicators.ema21);
    emaFastSeries.applyOptions({ visible: document.querySelector('#ema-fast-toggle').checked });
    emaSlowSeries.applyOptions({ visible: document.querySelector('#ema-slow-toggle').checked });
    if (initial) chart.timeScale().fitContent();
    else chart.timeScale().scrollToRealTime();
    ui.empty.classList.add('hidden');
    ui.quoteUnit.textContent = snapshot.currency || market.quote;
    renderQuote(state.currentBar, false);
    renderIndicatorValues(indicators);
    updateScore(indicators);
    const exchangeTime = new Date(state.currentBar.time * 1000).toLocaleString('tr-TR', { timeZone: snapshot.exchangeTimezone || 'Europe/Istanbul' });
    ui.update.textContent = `Veri zamanı · ${exchangeTime}`;
    ui.chartFootnote.textContent = `Yahoo Finance · gecikmeli · ${intervalLabels[state.interval]} · ${candles.length} mum`;
    renderMarketSession(market, snapshot.marketOpen);
    setStatus('stale', 'Yahoo · gecikmeli');
    ui.runAi.disabled = true;
    state.prices.set(market.symbol, { close: state.currentBar.close, change: state.currentBar.close - state.currentBar.open });
    renderMarketList();
  } catch (error) {
    if (requestId !== state.requestId) return;
    if (initial) throw error;
    ui.update.textContent = 'Gecikmeli veri yenilenemedi';
    setStatus('error', 'Yahoo güncellemesi alınamadı');
  }
}

function precisionFromScale(scale) {
  if (!Number.isFinite(scale) || scale < 1) return null;
  const digits = Math.round(Math.log10(scale));
  return digits >= 0 && digits <= 8 ? digits : null;
}

// Spot gold trades from Sunday 22:00 to Friday 21:00 UTC, with a short daily
// break. TradingView shows the last quote as "closed" outside that window.
function goldSpotOpen(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const minute = Number(values.hour) * 60 + Number(values.minute);
  if (values.weekday === 'Sat') return false;
  if (values.weekday === 'Sun') return minute >= 22 * 60;
  if (values.weekday === 'Fri') return minute < 21 * 60;
  return minute < 21 * 60 || minute >= 22 * 60;
}

async function fetchTradingViewQuote(tvSymbol) {
  const fields = 'close,close%7C1,change,change_abs,open,high,low,pricescale,update_mode,description,currency';
  const response = await fetch(`https://scanner.tradingview.com/symbol?symbol=${encodeURIComponent(tvSymbol)}&fields=${fields}`);
  if (!response.ok) throw new Error(`TradingView ${response.status}`);
  const body = await response.json();
  if (body?.code === 'symbol_not_exists') throw new Error('TradingView bu sembolü tanımıyor.');
  const price = Number(body.close ?? body['close|1']);
  const open = Number(body.open);
  const changeAbs = Number(body.change_abs);
  const changePercent = Number(body.change);
  return {
    symbol: tvSymbol,
    description: body.description,
    currency: body.currency,
    price,
    open,
    high: Number(body.high),
    low: Number(body.low),
    priceScale: Number(body.pricescale),
    change: Number.isFinite(changeAbs) ? changeAbs : Number.isFinite(open) ? price - open : null,
    changePercent: Number.isFinite(changePercent)
      ? changePercent
      : Number.isFinite(open) && open ? (price - open) / open * 100 : null,
    fetchedAt: Math.floor(Date.now() / 1000),
  };
}

async function fetchBybitCandles(symbol, interval) {
  const response = await fetch(`https://api.bybit.com/v5/market/kline?category=spot&symbol=${symbol}&interval=${bybitInterval[interval]}&limit=200`);
  if (!response.ok) throw new Error(`Bybit ${response.status}`);
  const body = await response.json();
  const list = body?.result?.list;
  if (!Array.isArray(list) || !list.length) throw new Error('Bybit mum döndürmedi.');
  return list.slice().reverse().map((row) => ({
    time: Math.floor(Number(row[0]) / 1000),
    open: Number(row[1]), high: Number(row[2]), low: Number(row[3]),
    close: Number(row[4]), volume: Number(row[5]),
  }));
}

async function loadSpotMarket(market, requestId) {
  const chartSymbol = market.chartSymbol || market.symbol;
  state.socketSymbol = chartSymbol;
  ui.change.textContent = '—';
  ui.change.className = 'price-change flat';
  ui.update.textContent = 'TradingView kotasyonu alınıyor';
  ui.update.removeAttribute('title');
  try {
    const rows = invoke
      ? await invoke('fetch_intraday_candles', { source: 'bybit', symbol: chartSymbol, interval: state.interval })
      : await fetchBybitCandles(chartSymbol, state.interval);
    if (requestId !== state.requestId) return;
    state.candles = rows.map(normalizeCandle).filter((bar) => Number.isFinite(bar.time));
    if (!state.candles.length) throw new Error('Altın grafiği boş döndü.');
    paintInitialBars();
    ui.empty.classList.add('hidden');
    ui.chartFootnote.textContent = `Grafik ${chartSymbol} · ${intervalLabels[state.interval]} · ${state.candles.length} mum`;
    connectSocket(requestId);
  } catch (error) {
    if (requestId !== state.requestId) return;
    ui.empty.querySelector('strong').textContent = 'Grafik yüklenemedi';
    ui.empty.querySelector('span:last-child').textContent = String(error || 'Altın grafiği alınamadı.');
    ui.chartFootnote.textContent = 'Kotasyon yine de canlı';
  }
  await refreshSpotQuote(market, requestId, true);
  clearInterval(state.spotQuoteTimer);
  state.spotQuoteTimer = window.setInterval(() => void refreshSpotQuote(market, requestId, false), 5_000);
}

async function refreshSpotQuote(market, requestId, initial) {
  try {
    const raw = invoke
      ? await invoke('fetch_spot_quote', { symbol: market.tvSymbol })
      : await fetchTradingViewQuote(market.tvSymbol);
    if (requestId !== state.requestId) return;
    const quote = normalizeSpotQuote(raw, market);
    state.spotQuote = quote;
    state.prices.set(market.symbol, { close: quote.price, change: quote.change ?? 0 });
    renderSpotQuote(quote);
    renderMarketList();
  } catch (error) {
    if (requestId !== state.requestId) return;
    if (initial) {
      setStatus('error', 'TradingView kotasyonu alınamadı');
      ui.update.textContent = 'TradingView kotasyonu alınamadı';
      ui.update.title = String(error || 'TradingView kotasyonu alınamadı');
    }
  }
}

function normalizeSpotQuote(raw, market) {
  const price = Number(raw?.price);
  if (!Number.isFinite(price)) throw new Error('Kotasyon fiyatı okunamadı.');
  const change = Number(raw?.changeAbs ?? raw?.change_abs ?? raw?.change);
  const percent = Number(raw?.changePercent ?? raw?.change_percent);
  return {
    price,
    change: Number.isFinite(change) ? change : null,
    percent: Number.isFinite(percent) ? percent : null,
    open: Number(raw?.open),
    high: Number(raw?.high),
    low: Number(raw?.low),
    scale: Number(raw?.priceScale ?? raw?.pricescale),
    currency: raw?.currency || market.quote,
    fetchedAt: Number(raw?.fetchedAt) || Math.floor(Date.now() / 1000),
  };
}

function renderSpotQuote(quote) {
  const digits = precisionFromScale(quote.scale) ?? getPrecision(state.symbol);
  const signed = (value) => `${value > 0 ? '+' : ''}${fmt(value, digits)}`;
  ui.price.textContent = fmt(quote.price, digits);
  ui.quoteUnit.textContent = quote.currency;
  if (quote.change == null) {
    ui.change.textContent = '—';
    ui.change.className = 'price-change flat';
  } else {
    ui.change.textContent = `${signed(quote.change)} ${quote.percent > 0 ? '+' : ''}${fmt(quote.percent ?? 0, 2)}%`;
    ui.change.className = `price-change ${quote.change > 0 ? 'up' : quote.change < 0 ? 'down' : 'flat'}`;
  }
  const ohlc = [
    ['O', quote.open], ['Y', quote.high], ['D', quote.low], ['K', quote.price],
  ].map(([label, value]) => `${label} ${Number.isFinite(value) ? fmt(value, digits) : '—'}`).join('   ');
  ui.chartPriceMeta.textContent = ohlc;
  const open = goldSpotOpen();
  const stamp = new Date(quote.fetchedAt * 1000).toLocaleTimeString('tr-TR', {
    timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  ui.update.textContent = open ? `Canlı · TradingView · ${stamp}` : `Spot kapalı · son kotasyon ${stamp}`;
  setStatus(open ? 'live' : 'stale', open ? 'Spot altın · canlı' : 'Spot altın · kapalı');
  renderMarketSession(selectedMarket());
}

function paintInitialBars() {
  candleSeries.setData(state.candles);
  volumeSeries.setData(state.candles.map((bar) => ({
    time: bar.time,
    value: bar.volume,
    color: bar.close >= bar.open ? 'rgba(72,200,154,.30)' : 'rgba(238,117,109,.30)',
  })));
  const series = computeIndicators(state.candles);
  emaFastSeries.setData(series.ema9);
  emaSlowSeries.setData(series.ema21);
  chart.timeScale().fitContent();
  const latest = state.candles.at(-1);
  if (latest) {
    const precision = getPrecision(state.socketSymbol || state.symbol);
    ui.chartPriceMeta.textContent = `O ${fmt(latest.open, precision)}   Y ${fmt(latest.high, precision)}   D ${fmt(latest.low, precision)}   K ${fmt(latest.close, precision)}`;
    if (state.source !== 'tv') ui.price.textContent = fmt(latest.close, precision);
  }
  emaFastSeries.applyOptions({ visible: document.querySelector('#ema-fast-toggle').checked });
  emaSlowSeries.applyOptions({ visible: document.querySelector('#ema-slow-toggle').checked });
}

function socketEndpoints() {
  if (state.source === 'binance') {
    const klineStream = `${state.symbol.toLowerCase()}@kline_${state.interval}`;
    const tradeStream = `${state.symbol.toLowerCase()}@trade`;
    return [
      `wss://stream.binance.com:9443/stream?streams=${klineStream}/${tradeStream}`,
      `wss://data-stream.binance.vision/stream?streams=${klineStream}/${tradeStream}`,
    ];
  }
  return [
    'wss://stream.bybit.tr/v5/public/linear',
    'wss://stream.bybit.com/v5/public/linear',
  ];
}

function connectSocket(requestId) {
  clearInterval(state.heartbeatTimer);
  clearInterval(state.staleTimer);
  state.heartbeatTimer = null;
  state.staleTimer = null;
  const endpoints = socketEndpoints();
  const endpoint = endpoints[state.socketEndpointIndex % endpoints.length];
  setStatus('stale', state.retryCount ? 'Canlı akış yeniden bağlanıyor' : 'Canlı akışa bağlanıyor');
  let socket;
  try { socket = new WebSocket(endpoint); }
  catch { scheduleReconnect(requestId, 'Canlı bağlantı başlatılamadı'); return; }
  state.socket = socket;

  socket.onopen = () => {
    if (requestId !== state.requestId) return socket.close();
    state.retryCount = 0;
    if (state.source !== 'tv') setStatus('stale', 'Akış açık · ilk tick bekleniyor');
    // Every Bybit socket needs its subscription, including the spot screen: its
    // chart is fed by Bybit while the price itself comes from TradingView.
    if (state.source !== 'binance') {
      const interval = bybitInterval[state.interval];
      const streamSymbol = state.socketSymbol || state.symbol;
      socket.send(JSON.stringify({ op: 'subscribe', args: [`kline.${interval}.${streamSymbol}`, `publicTrade.${streamSymbol}`] }));
      state.heartbeatTimer = window.setInterval(() => {
        if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ op: 'ping' }));
      }, 20_000);
    }
  };

  socket.onmessage = (event) => {
    if (requestId !== state.requestId) return;
    let message;
    try { message = JSON.parse(event.data); } catch { return; }
    if (state.source === 'binance') {
      const bar = parseBinanceBar(message);
      if (bar) acceptLiveBar(bar);
      const trade = parseBinanceTrade(message);
      if (trade) acceptLiveTrade(trade);
    } else {
      const bar = parseBybitBar(message);
      if (bar) acceptLiveBar(bar);
      const trade = parseBybitTrade(message);
      if (trade) acceptLiveTrade(trade);
    }
  };

  socket.onerror = () => {};
  socket.onclose = () => {
    clearInterval(state.heartbeatTimer);
    if (requestId !== state.requestId) return;
    if (!state.live && state.retryCount === 0 && state.socketEndpointIndex < endpoints.length - 1) {
      state.socketEndpointIndex += 1;
    }
    state.live = false;
    setScoreWaiting('Canlı akış kesildi');
    setStatus('stale', 'Akış kesildi · yeniden bağlanıyor');
    scheduleReconnect(requestId);
  };

  state.staleTimer = window.setInterval(() => {
    if (state.source === 'tv' || !state.live || !state.lastTickAt) return;
    if (Date.now() - state.lastTickAt > state.liveTimeoutMs) {
      state.live = false;
      setScoreWaiting('Akış durakladı');
      setStatus('stale', 'Akış güncellenmiyor');
    }
  }, 5_000);
}

function scheduleReconnect(requestId, label) {
  if (label) setStatus('stale', label);
  clearTimeout(state.reconnectTimer);
  state.retryCount += 1;
  const delay = Math.min(15_000, 800 * 2 ** Math.min(state.retryCount, 4));
  state.reconnectTimer = window.setTimeout(() => {
    if (requestId === state.requestId) connectSocket(requestId);
  }, delay);
}

function parseBinanceBar(message) {
  const k = message?.k;
  if (!k || message.e !== 'kline') return null;
  const bar = { time: Math.floor(Number(k.t) / 1000), open: Number(k.o), high: Number(k.h), low: Number(k.l), close: Number(k.c), volume: Number(k.v) };
  return Object.values(bar).every(Number.isFinite) ? bar : null;
}

function parseBybitBar(message) {
  const item = message?.data?.[0];
  if (!item || !String(message.topic || '').startsWith('kline.')) return null;
  const bar = { time: Math.floor(Number(item.start) / 1000), open: Number(item.open), high: Number(item.high), low: Number(item.low), close: Number(item.close), volume: Number(item.volume) };
  return Object.values(bar).every(Number.isFinite) ? bar : null;
}

function parseBinanceTrade(message) {
  if (message.stream && message.data && message.data.e === 'trade') {
    return { price: Number(message.data.p), time: Math.floor(Number(message.data.T) / 1000) };
  }
  if (message.e === 'trade') {
    return { price: Number(message.p), time: Math.floor(Number(message.T) / 1000) };
  }
  return null;
}

function parseBybitTrade(message) {
  const item = message?.data?.[0];
  if (!item || !String(message.topic || '').startsWith('publicTrade.')) return null;
  return { price: Number(item.p), time: Math.floor(Number(item.T) / 1000) };
}

function acceptLiveTrade(trade) {
  if (!trade || !Number.isFinite(trade.price)) return;
  if (state.source === 'tv') return;
  state.lastTradePrice = trade.price;
  state.lastTickAt = Date.now();
  const precision = getPrecision(state.symbol);
  ui.price.textContent = fmt(trade.price, precision);
}

function acceptLiveBar(bar) {
  const latest = state.candles.at(-1);
  if (latest && bar.time < latest.time) return;
  if (latest && bar.time === latest.time) state.candles[state.candles.length - 1] = bar;
  else state.candles.push(bar);
  if (state.candles.length > MAX_BARS) state.candles.shift();
  state.currentBar = bar;
  state.live = true;
  state.lastTickAt = Date.now();
  evaluateOpenSignals(bar);
  checkPriceAlerts(bar);
  candleSeries.update(bar);
  volumeSeries.update({ time: bar.time, value: bar.volume, color: bar.close >= bar.open ? 'rgba(72,200,154,.36)' : 'rgba(238,117,109,.36)' });
  const indicators = computeIndicators(state.candles);
  updateIndicatorSeries(indicators, bar.time);
  if (state.source !== 'tv') renderQuote(bar, true);
  renderIndicatorValues(indicators);
  updateScore(indicators);
  updateLiveTimes();
  ui.empty.classList.add('hidden');
  if (state.source !== 'tv') {
    ui.chartFootnote.textContent = `Canlı · ${intervalLabels[state.interval]} · son ${state.candles.length} mum`;
    setStatus('live', 'Canlı akış');
  }
  ui.runAi.disabled = !state.aiReady || state.source === 'yahoo';
  renderMarketList();
}

function updateIndicatorSeries(indicators, time) {
  const fast = indicators.ema9.at(-1);
  const slow = indicators.ema21.at(-1);
  if (fast && Number.isFinite(fast.value)) emaFastSeries.update({ time, value: fast.value });
  if (slow && Number.isFinite(slow.value)) emaSlowSeries.update({ time, value: slow.value });
}

function computeIndicators(bars) {
  const closes = bars.map((bar) => bar.close);
  const ema9 = emaSeries(bars, 9);
  const ema12 = emaSeries(bars, 12);
  const ema21 = emaSeries(bars, 21);
  const ema26 = emaSeries(bars, 26);
  const macd = closes.map((_, index) => Number.isFinite(ema12[index]) && Number.isFinite(ema26[index]) ? ema12[index] - ema26[index] : null);
  const signal = emaArray(macd, 9);
  const histogram = macd.map((value, index) => Number.isFinite(value) && Number.isFinite(signal[index]) ? value - signal[index] : null);
  const rsi = rsiSeries(closes, 14);
  const vwap = sessionVwap(bars);
  const averageVolume = bars.map((_, index) => {
    const from = Math.max(0, index - 19);
    const part = bars.slice(from, index + 1);
    return part.reduce((sum, bar) => sum + bar.volume, 0) / part.length;
  });
  const volumeRatio = bars.map((bar, index) => averageVolume[index] > 0 ? bar.volume / averageVolume[index] : null);
  const latest = bars.length - 1;
  return {
    ema9: ema9.map((value, index) => Number.isFinite(value) ? { time: bars[index].time, value } : null).filter(Boolean),
    ema21: ema21.map((value, index) => Number.isFinite(value) ? { time: bars[index].time, value } : null).filter(Boolean),
    ema9Values: ema9,
    ema21Values: ema21,
    macd,
    macdSignal: signal,
    histogram,
    rsi,
    vwap,
    volumeRatio,
    latestIndex: latest,
  };
}

function emaSeries(bars, period) {
  return emaArray(bars.map((bar) => bar.close), period);
}

function emaArray(values, period) {
  const result = Array(values.length).fill(null);
  if (values.length < period) return result;
  const alpha = 2 / (period + 1);
  let seed = 0;
  for (let index = 0; index < period; index++) seed += values[index];
  let previous = seed / period;
  result[period - 1] = previous;
  for (let index = period; index < values.length; index++) {
    previous += alpha * (values[index] - previous);
    result[index] = previous;
  }
  return result;
}

function rsiSeries(values, period) {
  const result = Array(values.length).fill(null);
  if (values.length <= period) return result;
  let gain = 0, loss = 0;
  for (let index = 1; index <= period; index++) {
    const change = values[index] - values[index - 1];
    gain += Math.max(0, change); loss += Math.max(0, -change);
  }
  gain /= period; loss /= period;
  result[period] = rsiValue(gain, loss);
  for (let index = period + 1; index < values.length; index++) {
    const change = values[index] - values[index - 1];
    gain = (gain * (period - 1) + Math.max(0, change)) / period;
    loss = (loss * (period - 1) + Math.max(0, -change)) / period;
    result[index] = rsiValue(gain, loss);
  }
  return result;
}

function rsiValue(gain, loss) {
  if (loss === 0) return gain === 0 ? 50 : 100;
  return 100 - 100 / (1 + gain / loss);
}

function sessionVwap(bars) {
  const result = Array(bars.length).fill(null);
  let key = '', sumPV = 0, sumVolume = 0;
  for (let index = 0; index < bars.length; index++) {
    const bar = bars[index];
    const day = new Date(bar.time * 1000).toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
    if (day !== key) { key = day; sumPV = 0; sumVolume = 0; }
    const typical = (bar.high + bar.low + bar.close) / 3;
    sumPV += typical * bar.volume;
    sumVolume += bar.volume;
    if (sumVolume > 0) result[index] = sumPV / sumVolume;
  }
  return result;
}

function renderQuote(bar, isLive) {
  const market = selectedMarket();
  if (!market) return;
  const precision = getPrecision(state.symbol);
  ui.price.textContent = fmt(bar.close, precision);
  ui.quoteUnit.textContent = market.quote;
  const percent = bar.open ? ((bar.close - bar.open) / bar.open) * 100 : 0;
  const quotePeriod = state.source === 'yahoo'
    ? `${intervalLabels[state.interval]} · gecikmeli`
    : isLive ? intervalLabels[state.interval] : 'günlük mum';
  const changeText = `${percent > 0 ? '+' : ''}${fmt(percent, 2)}% · ${quotePeriod}`;
  ui.change.textContent = changeText;
  ui.change.className = `price-change ${percent > 0 ? 'up' : percent < 0 ? 'down' : 'flat'}`;
  ui.chartPriceMeta.textContent = `O ${fmt(bar.open, precision)}   Y ${fmt(bar.high, precision)}   D ${fmt(bar.low, precision)}   K ${fmt(bar.close, precision)}`;
  state.prices.set(market.symbol, { close: bar.close, change: bar.close - bar.open });
}

function renderIndicatorValues(indicators) {
  const i = indicators.latestIndex;
  const bar = state.candles[i];
  const rsi = indicators.rsi[i];
  const macd = indicators.macd[i];
  const macdSignal = indicators.macdSignal[i];
  const histogram = indicators.histogram[i];
  const fast = indicators.ema9Values[i];
  const slow = indicators.ema21Values[i];
  const vwap = indicators.vwap[i];
  const ratio = indicators.volumeRatio[i];

  ui.rsi.textContent = Number.isFinite(rsi) ? fmt(rsi, 1) : '—';
  setIndicatorTone(ui.rsiState, Number.isFinite(rsi) && rsi < 35 ? 'Düşük bölge' : Number.isFinite(rsi) && rsi > 65 ? 'Yüksek bölge' : 'Nötr bölge', Number.isFinite(rsi) && rsi < 35 ? 'up' : Number.isFinite(rsi) && rsi > 65 ? 'down' : '');
  ui.macd.textContent = Number.isFinite(macd) ? fmt(macd, 3) : '—';
  setIndicatorTone(ui.macdState, Number.isFinite(histogram) ? `${histogram >= 0 ? 'Pozitif' : 'Negatif'} · sinyal ${fmt(macdSignal, 3)}` : 'Hesaplanıyor', Number.isFinite(histogram) ? histogram >= 0 ? 'up' : 'down' : '');
  ui.ema.textContent = Number.isFinite(fast) && Number.isFinite(slow) ? `${fmt(fast)} / ${fmt(slow)}` : '—';
  setIndicatorTone(ui.emaState, Number.isFinite(fast) && Number.isFinite(slow) ? fast >= slow ? 'EMA 9 üstte' : 'EMA 9 altta' : 'Hesaplanıyor', Number.isFinite(fast) && Number.isFinite(slow) ? fast >= slow ? 'up' : 'down' : '');
  ui.vwap.textContent = Number.isFinite(vwap) ? fmt(vwap) : '—';
  setIndicatorTone(ui.vwapState, Number.isFinite(vwap) ? bar.close >= vwap ? 'Fiyat üstte' : 'Fiyat altta' : 'Hacim bekleniyor', Number.isFinite(vwap) ? bar.close >= vwap ? 'up' : 'down' : '');
  ui.volumeRatio.textContent = Number.isFinite(ratio) ? `${fmt(ratio, 2)}×` : '—';
  setIndicatorTone(ui.volumeState, Number.isFinite(ratio) ? ratio >= 1.2 ? 'Ortalamadan yüksek' : '20 mum ortalaması' : 'Hesaplanıyor', Number.isFinite(ratio) && ratio >= 1.2 ? 'up' : '');
}

function setIndicatorTone(element, text, tone) {
  element.textContent = text;
  element.className = tone;
}

function updateScore(indicators) {
  if (!state.live || state.candles.length < 32) {
    setScoreWaiting(state.live ? 'Gösterge hazırlanıyor' : 'Canlı akış bekleniyor');
    return;
  }
  const analysis = state.method === 'ict' ? analyzeIct() : analyzeTechnical(indicators);
  state.lastAnalysis = analysis;
  const horizonThreshold = ['scalp', 'session', 'swing'].includes(state.horizon) ? 3 : 2;
  let action = 'HOLD';
  if (analysis.score >= horizonThreshold) action = 'BUY';
  if (analysis.score <= -horizonThreshold) action = 'SELL';
  const confidence = Math.min(100, Math.round(Math.abs(analysis.score) / analysis.maxScore * 100));
  ui.scoreNumber.textContent = String(confidence);
  ui.scoreDirection.className = `score-direction ${action === 'BUY' ? 'buy' : action === 'SELL' ? 'sell' : 'waiting'}`;
  ui.scoreDirection.textContent = action === 'BUY' ? 'AL · yukarı yön' : action === 'SELL' ? 'SAT · aşağı yön' : 'BEKLE · karışık';
  ui.scoreFill.style.width = `${confidence}%`;
  ui.scoreFill.className = action === 'BUY' ? 'buy' : action === 'SELL' ? 'sell' : '';
  const learned = Object.keys(learnedWeights()).length;
  ui.scoreExplanation.textContent = `${analysis.label} · ${intervalLabels[state.interval]} · ${horizonLabel(state.horizon)}.${learned ? ` ${learned} kurulumun geçmiş test ağırlığı uygulandı.` : ''} Puan, kazanma olasılığı değildir.`;
  renderConfluences(analysis.factors);
  renderTradePlan(action, confidence);
  if (action !== 'HOLD') maybeLogSignal(action, analysis, confidence);
  ui.runAi.disabled = !state.aiReady || state.source === 'yahoo';
}

function horizonLabel(horizon) {
  return { scalp: '1–5 dk', short: '5–30 dk', intraday: '30–120 dk', long: '2–8 sa', session: '2–8 sa', swing: '1–5 gün' }[horizon] || '30–120 dk';
}

function analyzeTechnical(indicators) {
  const i = indicators.latestIndex;
  const bar = state.candles[i];
  const factors = [];
  let score = 0;
  const weights = learnedWeights();
  const weightOf = (setup) => (setup && Number.isFinite(weights[setup]) ? weights[setup] : 1);
  const push = (text, direction, weight = 1, setup = null) => {
    const multiplier = weightOf(setup);
    factors.push({ text, direction, weight: multiplier });
    score += (direction === 'up' ? weight : direction === 'down' ? -weight : 0) * multiplier;
  };
  const fast = indicators.ema9Values[i], slow = indicators.ema21Values[i];
  const rsi = indicators.rsi[i], histogram = indicators.histogram[i], vwap = indicators.vwap[i], volumeRatio = indicators.volumeRatio[i];
  if (Number.isFinite(fast) && Number.isFinite(slow)) push(fast >= slow ? 'EMA 9, EMA 21 üzerinde' : 'EMA 9, EMA 21 altında', fast >= slow ? 'up' : 'down', 2, 'ema');
  // A signal that fights the larger interval is worth less, so the trend one
  // step up is weighed in (60 / 120 bars fetched once and cached).
  if (state.higherTrend) {
    const label = intervalLabels[state.higherTrendInterval] || state.higherTrendInterval;
    push(`Üst aralık (${label}) ${state.higherTrend === 'up' ? 'yukarı' : 'aşağı'} yönlü`, state.higherTrend, 1.5);
  }
  if (Number.isFinite(vwap)) push(bar.close >= vwap ? 'Fiyat gün içi VWAP üzerinde' : 'Fiyat gün içi VWAP altında', bar.close >= vwap ? 'up' : 'down', 1, 'vwap');
  if (Number.isFinite(histogram)) push(histogram >= 0 ? 'MACD histogramı pozitif' : 'MACD histogramı negatif', histogram >= 0 ? 'up' : 'down', 1, 'macd');
  if (Number.isFinite(rsi)) {
    if (rsi < 35) push('RSI 35 altında · zayıf momentum', 'up', 1, 'rsi');
    else if (rsi > 70) push('RSI 70 üzerinde · aşırı alım riski', 'down', 1, 'rsi');
    else if (rsi > 52) push('RSI orta çizginin üzerinde', 'up', 1, 'rsi');
    else if (rsi < 48) push('RSI orta çizginin altında', 'down', 1, 'rsi');
    else push('RSI nötr bantta', 'neutral', 1, 'rsi');
  }
  if (Number.isFinite(volumeRatio) && volumeRatio >= 1.2) push(bar.close >= bar.open ? 'Yüksek hacim yükselişi destekliyor' : 'Yüksek hacim düşüşü destekliyor', bar.close >= bar.open ? 'up' : 'down');
  const lookback = ['scalp', 'short'].includes(state.horizon) ? 12 : 20;
  const previous = state.candles.slice(-lookback - 1, -1);
  if (previous.length >= lookback) {
    const recentHigh = Math.max(...previous.map((item) => item.high));
    const recentLow = Math.min(...previous.map((item) => item.low));
    if (bar.close > recentHigh) push(`${lookback} mum tepesinin üzerinde kapanış`, 'up', 2);
    else if (bar.close < recentLow) push(`${lookback} mum dibinin altında kapanış`, 'down', 2);
  }
  return { score, maxScore: 2 * weightOf('ema') + weightOf('vwap') + weightOf('macd') + weightOf('rsi') + 3 + (state.higherTrend ? 1.5 : 0), factors, label: 'Teknik confluence' };
}

function analyzeIct() {
  const bars = state.candles;
  const latest = bars.at(-1);
  const factors = [];
  let score = 0;
  const weights = learnedWeights();
  const weightOf = (setup) => (setup && Number.isFinite(weights[setup]) ? weights[setup] : 1);
  const add = (text, direction, weight = 1, setup = null) => {
    const multiplier = weightOf(setup);
    factors.push({ text, direction, weight: multiplier });
    score += (direction === 'up' ? weight : direction === 'down' ? -weight : 0) * multiplier;
  };
  const prior = bars.slice(-31, -1);
  if (prior.length < 20) return { score: 0, maxScore: 6, factors: [{ text: 'ICT yapısı için daha fazla canlı mum gerekiyor', direction: 'neutral' }], label: 'ICT yapı analizi' };

  const swingHigh = findSwing(bars, 'high');
  const swingLow = findSwing(bars, 'low');
  let bullishBos = false, bearishBos = false;
  if (swingHigh && latest.close > swingHigh.price && bars.at(-2).close <= swingHigh.price) {
    bullishBos = true; add('Yapı kırılımı (BOS) · son tepenin üstünde', 'up', 2);
  } else if (swingLow && latest.close < swingLow.price && bars.at(-2).close >= swingLow.price) {
    bearishBos = true; add('Yapı kırılımı (BOS) · son dibin altında', 'down', 2);
  }

  const liquidityWindow = bars.slice(-21, -1);
  const priorHigh = Math.max(...liquidityWindow.map((bar) => bar.high));
  const priorLow = Math.min(...liquidityWindow.map((bar) => bar.low));
  if (latest.high > priorHigh && latest.close < priorHigh) add('Üst likidite süpürüldü · fiyat aralığa döndü', 'down', 2);
  else if (latest.low < priorLow && latest.close > priorLow) add('Alt likidite süpürüldü · fiyat aralığa döndü', 'up', 2);
  else add('Son 20 mumda likidite süpürmesi yok', 'neutral');

  const twoBack = bars.at(-3);
  if (twoBack && latest.low > twoBack.high) add('Yukarı yönlü fair value gap oluştu', 'up', 1, 'fvg');
  else if (twoBack && latest.high < twoBack.low) add('Aşağı yönlü fair value gap oluştu', 'down', 1, 'fvg');
  else add('Yeni fair value gap yok', 'neutral', 1, 'fvg');

  const block = findOrderBlock(bars, bullishBos ? 'up' : bearishBos ? 'down' : null);
  if (block && latest.low <= block.high && latest.high >= block.low) {
    add(`${block.direction === 'up' ? 'Bullish' : 'Bearish'} order block alanı test ediliyor`, block.direction, 1, 'ob');
  } else if (block) {
    add(`${block.direction === 'up' ? 'Bullish' : 'Bearish'} order block alanı yakın değil`, 'neutral', 1, 'ob');
  } else {
    add('Yeni yapı kırılımı · order block teyidi yok', 'neutral', 1, 'ob');
  }

  const zone = liveSupplyDemand();
  if (zone === 'up') add('Talep bölgesi test ediliyor · arz/talep kurulumu', 'up', 1, 'sd');
  else if (zone === 'down') add('Arz bölgesi test ediliyor · arz/talep kurulumu', 'down', 1, 'sd');
  else add('Arz/talep bölgesinde taze tepki yok', 'neutral', 1, 'sd');
  if (state.higherTrend) {
    const label = intervalLabels[state.higherTrendInterval] || state.higherTrendInterval;
    add(`Üst aralık (${label}) ${state.higherTrend === 'up' ? 'yukarı' : 'aşağı'} yönlü`, state.higherTrend, 1.5);
  }
  return { score, maxScore: 4 + weightOf('fvg') + weightOf('ob') + weightOf('sd') + (state.higherTrend ? 1.5 : 0), factors, label: 'ICT · BOS, likidite, FVG, order block ve arz/talep' };
}

// The backtest ranks supply/demand near the top, so the ICT card checks the
// same setup live: an impulse candle followed by a pullback into its base.
function liveSupplyDemand() {
  const bars = state.candles;
  const index = bars.length - 1;
  if (index < 4) return null;
  const impulse = bars[index - 1];
  const base = bars[index - 2];
  const range = atrSeries(bars, backtestSettings.atrPeriod)[index - 1];
  if (!Number.isFinite(range) || Math.abs(impulse.close - impulse.open) < range * 1.5) return null;
  const up = impulse.close > impulse.open;
  if (up && bars[index].low <= base.high && bars[index].close > base.low) return 'up';
  if (!up && bars[index].high >= base.low && bars[index].close < base.high) return 'down';
  return null;
}

function findSwing(bars, field) {
  for (let index = bars.length - 3; index >= Math.max(2, bars.length - 34); index--) {
    const current = bars[index][field];
    const left = bars[index - 1][field], right = bars[index + 1][field];
    if (field === 'high' && current > left && current >= right) return { price: current, index };
    if (field === 'low' && current < left && current <= right) return { price: current, index };
  }
  return null;
}

function findOrderBlock(bars, direction) {
  if (!direction) return null;
  const start = Math.max(0, bars.length - 13);
  for (let index = bars.length - 2; index >= start; index--) {
    const bar = bars[index];
    const bearish = bar.close < bar.open;
    if ((direction === 'up' && bearish) || (direction === 'down' && !bearish)) {
      return { low: bar.low, high: bar.high, direction };
    }
  }
  return null;
}

/* ── Geri test ─────────────────────────────────────────────
   Replays historical bars one by one: a setup only sees the bars that came
   before it, then the trade is walked forward against a fixed ATR stop and a
   fixed reward multiple. Every system pays the same costs, so the ranking is
   about the setup, not about tuning. */
const backtestSettings = {
  limit: 5000, warmup: 60, atrPeriod: 14, stopAtr: 1.2, rewardRatio: 2, maxHold: 24, minTrades: 10,
  // Round-trip commission plus slippage; a 2R target is not 2R after costs.
  feeRate: 0.0005, slipRate: 0.0002,
};

/* The same setup at neighbouring settings: if only one pair of numbers works,
   the result is probably luck. */
/* A tight stop can be smaller than the round-trip commission, which is worth
   seeing rather than hiding: the commission is set in the test panel. */
const feeStoreKey = 'piyasa:fee';

function readFeePercent() {
  const value = Number(localStorage.getItem(feeStoreKey));
  return Number.isFinite(value) && value >= 0 ? value : 0.05;
}

function applyFee() {
  backtestSettings.feeRate = readFeePercent() / 100;
}

const sensitivityVariants = [
  { stopAtr: 1, rewardRatio: 2 },
  { stopAtr: 1.2, rewardRatio: 1.5 },
  { stopAtr: 1.5, rewardRatio: 2 },
];

const backtestStoreKey = 'piyasa:backtest';
// Every account's records, pulled from the shared table; the weights are learned
// from the whole pool so a fresh install starts with the crowd's evidence.
const globalRunsKey = 'piyasa:global-runs';

function readGlobalRuns() {
  try {
    const list = JSON.parse(localStorage.getItem(globalRunsKey) || '[]');
    return Array.isArray(list) ? list.filter((row) => row && row.systems) : [];
  } catch {
    return [];
  }
}

function loadBacktestStore() {
  try {
    const parsed = JSON.parse(localStorage.getItem(backtestStoreKey) || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const store = {};
    for (const [key, entry] of Object.entries(parsed)) {
      const [symbol, interval] = key.split('|');
      if (isValidBacktestRecord({ ...entry, symbol, interval })) store[key] = entry;
    }
    if (Object.keys(store).length !== Object.keys(parsed).length) {
      localStorage.setItem(backtestStoreKey, JSON.stringify(store));
    }
    return store;
  } catch {
    return {};
  }
}

/* Each completed run records how every setup traded, and the live score reads
   those records back: a setup that earned +0,4R speaks louder than one that
   lost ground, and runs accumulate across symbols and intervals. Without a
   record a setup keeps its nominal weight of 1. */
function learnedWeights() {
  const totals = {};
  const shared = readGlobalRuns();
  const entries = shared.length ? shared : Object.values(loadBacktestStore());
  for (const entry of entries) {
    for (const [id, stats] of Object.entries(entry?.systems || {})) {
      if (!stats || !Number.isFinite(stats.avgR) || stats.count < backtestSettings.minTrades) continue;
      const bucket = totals[id] || (totals[id] = { sum: 0, count: 0, testSum: 0, testCount: 0 });
      bucket.sum += stats.avgR * stats.count;
      bucket.count += stats.count;
      if (Number.isFinite(stats.testAvgR) && Number.isInteger(stats.testCount) && stats.testCount > 0) {
        bucket.testSum += stats.testAvgR * stats.testCount;
        bucket.testCount += stats.testCount;
      }
    }
  }
  const weights = {};
  for (const [id, bucket] of Object.entries(totals)) {
    if (!bucket.count) continue;
    const weight = weightFromStats({
      avgR: bucket.sum / bucket.count,
      testAvgR: bucket.testCount ? bucket.testSum / bucket.testCount : undefined,
      testCount: bucket.testCount,
    });
    if (weight !== null) weights[id] = weight;
  }
  return weights;
}

function atrSeries(bars, period) {
  const result = Array(bars.length).fill(null);
  if (bars.length < period) return result;
  const ranges = bars.map((bar, index) => {
    if (!index) return bar.high - bar.low;
    const previous = bars[index - 1].close;
    return Math.max(bar.high - bar.low, Math.abs(bar.high - previous), Math.abs(bar.low - previous));
  });
  let sum = 0;
  for (let index = 0; index < bars.length; index++) {
    sum += ranges[index];
    if (index >= period) sum -= ranges[index - period];
    if (index >= period - 1) result[index] = sum / period;
  }
  return result;
}

function backtestContext(bars) {
  const closes = bars.map((bar) => bar.close);
  const ema9 = emaArray(closes, 9);
  const ema12 = emaArray(closes, 12);
  const ema21 = emaArray(closes, 21);
  const ema26 = emaArray(closes, 26);
  const macd = closes.map((_, index) => Number.isFinite(ema12[index]) && Number.isFinite(ema26[index]) ? ema12[index] - ema26[index] : null);
  const signal = emaArray(macd, 9);
  const histogram = macd.map((value, index) => Number.isFinite(value) && Number.isFinite(signal[index]) ? value - signal[index] : null);
  const rollHigh = [];
  const rollLow = [];
  for (let index = 0; index < bars.length; index++) {
    const part = bars.slice(Math.max(0, index - 20), index);
    rollHigh.push(part.length ? Math.max(...part.map((bar) => bar.high)) : null);
    rollLow.push(part.length ? Math.min(...part.map((bar) => bar.low)) : null);
  }
  return { bars, ema9, ema21, histogram, rsi: rsiSeries(closes, 14), vwap: sessionVwap(bars), atr: atrSeries(bars, backtestSettings.atrPeriod), rollHigh, rollLow };
}

function lastBlock(bars, index, direction) {
  for (let probe = index - 1; probe >= Math.max(0, index - 10); probe--) {
    const bearish = bars[probe].close < bars[probe].open;
    if ((direction === 'up' && bearish) || (direction === 'down' && !bearish)) {
      return { low: bars[probe].low, high: bars[probe].high };
    }
  }
  return null;
}

const backtestSystems = [
  {
    id: 'fvg',
    name: 'FVG',
    detail: 'Dengesizlik + geri çekilme',
    signal: ({ bars }, index) => {
      for (let probe = index - 1; probe >= Math.max(2, index - 10); probe--) {
        const earlier = bars[probe - 2];
        const later = bars[probe];
        if (earlier.high < later.low && bars[index].low <= later.low && bars[index].close > earlier.high) return 'up';
        if (earlier.low > later.high && bars[index].high >= later.high && bars[index].close < earlier.low) return 'down';
      }
      return null;
    },
  },
  {
    id: 'ob',
    name: 'Order block',
    detail: 'Yapı kırılımı sonrası blok testi',
    signal: ({ bars, rollHigh, rollLow }, index) => {
      for (let probe = index - 1; probe >= Math.max(2, index - 14); probe--) {
        const high = rollHigh[probe];
        const low = rollLow[probe];
        if (high === null || low === null) continue;
        if (bars[probe].close > high) {
          const block = lastBlock(bars, probe, 'up');
          if (block && bars[index].low <= block.high && bars[index].close >= block.low) return 'up';
        } else if (bars[probe].close < low) {
          const block = lastBlock(bars, probe, 'down');
          if (block && bars[index].high >= block.low && bars[index].close <= block.high) return 'down';
        }
      }
      return null;
    },
  },
  {
    id: 'sd',
    name: 'Arz / talep',
    detail: 'Darbeli hareketin tabanı',
    signal: ({ bars, atr }, index) => {
      const impulse = bars[index - 1];
      const base = bars[index - 2];
      if (!impulse || !base || !Number.isFinite(atr[index - 1])) return null;
      if (Math.abs(impulse.close - impulse.open) < atr[index - 1] * 1.5) return null;
      const up = impulse.close > impulse.open;
      if (up && bars[index].low <= base.high && bars[index].close > base.low) return 'up';
      if (!up && bars[index].high >= base.low && bars[index].close < base.high) return 'down';
      return null;
    },
  },
  {
    id: 'ema',
    name: 'EMA 9 / 21',
    detail: 'Kesişim',
    signal: ({ ema9, ema21 }, index) => {
      const fast = ema9[index], slow = ema21[index], fastBefore = ema9[index - 1], slowBefore = ema21[index - 1];
      if (![fast, slow, fastBefore, slowBefore].every(Number.isFinite)) return null;
      if (fastBefore <= slowBefore && fast > slow) return 'up';
      if (fastBefore >= slowBefore && fast < slow) return 'down';
      return null;
    },
  },
  {
    id: 'rsi',
    name: 'RSI 14',
    detail: 'Aşırı bölgeden dönüş',
    signal: ({ rsi }, index) => {
      const now = rsi[index], before = rsi[index - 1];
      if (!Number.isFinite(now) || !Number.isFinite(before)) return null;
      if (before < 30 && now >= 30) return 'up';
      if (before > 70 && now <= 70) return 'down';
      return null;
    },
  },
  {
    id: 'macd',
    name: 'MACD',
    detail: 'Histogram sıfır kesişimi',
    signal: ({ histogram }, index) => {
      const now = histogram[index], before = histogram[index - 1];
      if (!Number.isFinite(now) || !Number.isFinite(before)) return null;
      if (before < 0 && now >= 0) return 'up';
      if (before > 0 && now <= 0) return 'down';
      return null;
    },
  },
  {
    id: 'vwap',
    name: 'VWAP',
    detail: 'Gün içi geri kazanım',
    signal: ({ bars, vwap }, index) => {
      const now = vwap[index], before = vwap[index - 1];
      if (!Number.isFinite(now) || !Number.isFinite(before)) return null;
      if (bars[index - 1].close < before && bars[index].close > now) return 'up';
      if (bars[index - 1].close > before && bars[index].close < now) return 'down';
      return null;
    },
  },
];

function simulateTrades(context, system, settings = backtestSettings) {
  const { bars, atr } = context;
  const trades = [];
  for (let index = settings.warmup; index < bars.length - 2; index++) {
    if (!Number.isFinite(atr[index]) || atr[index] <= 0) continue;
    const direction = system.signal(context, index);
    if (!direction) continue;
    const entry = bars[index].close;
    const risk = atr[index] * settings.stopAtr;
    const stop = direction === 'up' ? entry - risk : entry + risk;
    const target = direction === 'up' ? entry + risk * settings.rewardRatio : entry - risk * settings.rewardRatio;
    let outcome = null;
    let exit = index;
    const last = Math.min(bars.length - 1, index + settings.maxHold);
    for (let probe = index + 1; probe <= last; probe++) {
      exit = probe;
      const bar = bars[probe];
      // The stop is checked first: when a bar covers both levels the trade counts as a loss.
      if (direction === 'up' ? bar.low <= stop : bar.high >= stop) { outcome = -1; break; }
      if (direction === 'up' ? bar.high >= target : bar.low <= target) { outcome = settings.rewardRatio; break; }
    }
    if (outcome === null) {
      const move = direction === 'up' ? bars[exit].close - entry : entry - bars[exit].close;
      outcome = Math.max(-1, Math.min(settings.rewardRatio, move / risk));
    }
    outcome = Math.max(-1, Math.min(settings.rewardRatio, outcome - tradeCostR(entry, risk, settings.feeRate, settings.slipRate)));
    trades.push({ direction, entry, result: outcome, openTime: bars[index].time, closeTime: bars[exit].time });
    index = exit;
  }
  return trades;
}

function summarizeTrades(trades) {
  const count = trades.length;
  if (!count) return { count: 0, winRate: 0, avgR: 0, totalR: 0, profitFactor: 0 };
  let wins = 0, grossWin = 0, grossLoss = 0, totalR = 0;
  for (const trade of trades) {
    totalR += trade.result;
    if (trade.result > 0) { wins += 1; grossWin += trade.result; } else grossLoss += Math.abs(trade.result);
  }
  return {
    count,
    winRate: (wins / count) * 100,
    avgR: totalR / count,
    totalR,
    profitFactor: grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? Infinity : 0,
  };
}

/* The history walk works for any market and interval, so the single-symbol run
   and the watchlist scan ask for bars through the same path. */
/* The chart, the single-symbol run, the scan and the higher-timeframe check all
   ask for the same bars, so a short-lived cache keeps one fetch serving them. */
const historyCache = new Map();
const historyCacheMs = 5 * 60_000;

async function fetchHistoryFor(market, interval, limit) {
  if (!market) return [];
  const source = market.sources?.[0] || state.source;
  if (source === 'yahoo') return market.symbol === state.symbol ? state.candles.slice() : [];
  const chartSymbol = market.tvSymbol ? market.chartSymbol || market.symbol : market.symbol;
  const venue = source === 'tv' ? 'bybit' : source;
  const cacheKey = `${venue}|${chartSymbol}|${interval}|${limit}`;
  const cached = historyCache.get(cacheKey);
  if (cached && Date.now() - cached.at < historyCacheMs) return cached.bars.slice();
  let bars;
  if (invoke) {
    const rows = await invoke('fetch_history', { source: venue, symbol: escapeSymbol(chartSymbol), interval, limit });
    bars = rows.map(normalizeCandle).filter((bar) => Number.isFinite(bar.time));
  } else {
    bars = await fetchHistoryInBrowser(venue, chartSymbol, interval, limit);
  }
  if (bars.length) historyCache.set(cacheKey, { at: Date.now(), bars });
  return bars;
}

async function fetchBacktestHistory(limit) {
  return fetchHistoryFor(selectedMarket(), state.interval, limit);
}

/* The interval one step above the chart gives the live score a trend filter. */
async function refreshHigherTrend(market = selectedMarket(), requestId = state.requestId) {
  const interval = higherInterval[state.interval];
  state.higherTrend = null;
  state.higherTrendInterval = interval || null;
  if (!market || !interval || interval === state.interval) return;
  if ((market.sources?.[0] || state.source) === 'yahoo') return;
  try {
    const bars = await fetchHistoryFor(market, interval, 400);
    if (requestId !== state.requestId || bars.length < 60) return;
    const closes = bars.map((bar) => bar.close);
    const fast = emaArray(closes, 21).at(-1);
    const slow = emaArray(closes, 50).at(-1);
    if (!Number.isFinite(fast) || !Number.isFinite(slow)) return;
    state.higherTrend = fast >= slow ? 'up' : 'down';
  } catch {
    state.higherTrend = null;
  }
}

async function fetchHistoryInBrowser(venue, chartSymbol, interval, limit) {
  // The browser fallback mirrors the desktop command: one response holds 1000
  // bars, so walk back with the end cursor until the depth is reached.
  const collect = async (fetchPage) => {
    let collected = [];
    let end = null;
    let oldestSeen = Number.POSITIVE_INFINITY;
    for (let page = 0; page < 6 && collected.length < limit; page++) {
      const batch = await fetchPage(end);
      if (!batch.length) break;
      const oldest = batch[0].time;
      if (oldest >= oldestSeen) break;
      oldestSeen = oldest;
      collected = batch.concat(collected);
      end = oldest * 1000 - 1;
    }
    return collected.slice(-limit);
  };
  if (venue === 'binance') {
    return collect(async (end) => {
      const window = end ? `&endTime=${end}` : '';
      const response = await fetch(`https://api.binance.com/api/v3/klines?symbol=${chartSymbol}&interval=${interval}&limit=1000${window}`);
      if (!response.ok) throw new Error(`Binance ${response.status}`);
      const rows = await response.json();
      return rows.map((row) => normalizeCandle({ time: Number(row[0]) / 1000, open: row[1], high: row[2], low: row[3], close: row[4], volume: row[5] }));
    });
  }
  if (!bybitInterval[interval]) throw new Error('Bu mum aralığında geri test için geçmiş yok.');
  return collect(async (end) => {
    const window = end ? `&end=${end}` : '';
    const response = await fetch(`https://api.bybit.com/v5/market/kline?category=linear&symbol=${chartSymbol}&interval=${bybitInterval[interval]}&limit=1000${window}`);
    if (!response.ok) throw new Error(`Bybit ${response.status}`);
    const body = await response.json();
    const rows = body?.result?.list || [];
    return rows.map((row) => normalizeCandle({ time: Number(row[0]) / 1000, open: row[1], high: row[2], low: row[3], close: row[4], volume: row[5] })).reverse();
  });
}

/* Every setup runs over the whole history and then over the two split halves:
   the older part it learns from and the newer part it is judged on. A third
   pass repeats it at neighbouring stop/target pairs to see whether the edge
   survives a small change. */
function buildResults(bars) {
  const { train, test: holdout } = splitWalkForward(bars);
  const context = backtestContext(bars);
  const learnContext = train.length ? backtestContext(train) : null;
  const judgeContext = holdout.length ? backtestContext(holdout) : null;
  return backtestSystems
    .map((system) => {
      const trades = simulateTrades(context, system);
      const stats = summarizeTrades(trades);
      const curve = equityCurve(trades);
      const holdoutStats = judgeContext ? summarizeTrades(simulateTrades(judgeContext, system)) : null;
      const trainStats = learnContext ? summarizeTrades(simulateTrades(learnContext, system)) : null;
      const sensitivity = sensitivitySpread(
        sensitivityVariants.map((variant) => summarizeTrades(
          simulateTrades(context, system, { ...backtestSettings, ...variant }),
        ).avgR),
      );
      return {
        ...system,
        stats,
        curve,
        trainStats,
        holdoutStats,
        sensitivity,
        score: stats.avgR * Math.min(1, stats.count / 30),
      };
    })
    .sort((a, b) => b.score - a.score);
}

async function runBacktest() {
  if (state.backtestBusy) return;
  applyFee();
  const button = document.querySelector('#run-backtest');
  const summary = document.querySelector('#backtest-summary');
  const table = document.querySelector('#backtest-table');
  state.backtestBusy = true;
  button.disabled = true;
  button.textContent = 'Geçmiş oynatılıyor…';
  summary.textContent = 'Geçmiş mumlar isteniyor…';
  table.replaceChildren();
  document.querySelector('#backtest-best').textContent = '';
  document.querySelector('#backtest-curve')?.replaceChildren();
  try {
    const bars = await fetchBacktestHistory(backtestSettings.limit);
    if (bars.length < backtestSettings.warmup + 30) throw new Error(`Geri test için yeterli mum yok (${bars.length} mum).`);
    const results = buildResults(bars);
    renderBacktest(results, bars);
    rememberBacktest(results, bars);
  } catch (error) {
    summary.textContent = String(error?.message || error || 'Geri test çalışmadı.');
  } finally {
    state.backtestBusy = false;
    button.disabled = false;
    button.textContent = 'Geçmişi test et';
  }
}

/* The whole watchlist at the chosen interval, one symbol after another. Each
   run is remembered, so one scan feeds the learned weights for every setup. */
async function scanWatchlist() {
  if (state.backtestBusy) return;
  applyFee();
  const button = document.querySelector('#scan-watchlist');
  const summary = document.querySelector('#backtest-summary');
  const table = document.querySelector('#backtest-table');
  const targets = markets.filter((market) => ['crypto', 'metals'].includes(market.group)).slice(0, 12);
  if (!targets.length) {
    summary.textContent = 'Taranacak sembol yok.';
    return;
  }
  state.backtestBusy = true;
  button.disabled = true;
  button.textContent = 'Taranıyor…';
  table.replaceChildren();
  document.querySelector('#backtest-best').textContent = '';
  document.querySelector('#backtest-curve')?.replaceChildren();
  const totals = {};
  let done = 0;
  try {
    for (const market of targets) {
      summary.textContent = `${market.symbol} · ${done + 1}/${targets.length} · geçmiş isteniyor…`;
      try {
        const bars = await fetchHistoryFor(market, state.interval, 3000);
        if (bars.length < backtestSettings.warmup + 30) continue;
        const results = buildResults(bars);
        rememberBacktest(results, bars, { symbol: market.symbol, interval: state.interval, silent: true });
        for (const result of results) {
          if (!result.stats.count) continue;
          const bucket = totals[result.id] || (totals[result.id] = {
            id: result.id, name: result.name, count: 0, winSum: 0, rSum: 0, symbols: 0,
          });
          bucket.count += result.stats.count;
          bucket.winSum += (result.stats.winRate / 100) * result.stats.count;
          bucket.rSum += result.stats.totalR;
          bucket.symbols += 1;
        }
      } catch {
        /* one unreachable symbol does not stop the scan */
      }
      done += 1;
    }
    const rows = rankScanRows(Object.values(totals).map((bucket) => ({
      ...bucket,
      avgR: bucket.count ? bucket.rSum / bucket.count : 0,
      winRate: bucket.count ? (bucket.winSum / bucket.count) * 100 : 0,
      effective: effectiveSample(bucket.count, bucket.symbols),
      totalR: bucket.rSum,
    })));
    renderScan(rows, done, targets.length);
  } catch (error) {
    summary.textContent = String(error?.message || error || 'Tarama çalışmadı.');
  } finally {
    state.backtestBusy = false;
    button.disabled = false;
    button.textContent = 'İzleme listesini tara';
  }
}

function renderBacktest(results, bars) {
  const summary = document.querySelector('#backtest-summary');
  const table = document.querySelector('#backtest-table');
  const days = Math.max(1, Math.round((bars.at(-1).time - bars[0].time) / 86400));
  const best = results.find((item) => item.stats.count >= backtestSettings.minTrades && item.stats.avgR > 0) || results[0];
  const latestAtr = atrSeries(bars, backtestSettings.atrPeriod).at(-1);
  const costR = Number.isFinite(latestAtr) && latestAtr > 0
    ? tradeCostR(bars.at(-1).close, latestAtr * backtestSettings.stopAtr, backtestSettings.feeRate, backtestSettings.slipRate)
    : 0;
  summary.textContent = `${state.symbol.replace('.IS', '')} · ${intervalLabels[state.interval]} · ${bars.length} mum · ${days} gün · işlem maliyeti ${fmt(costR, 2)}R`;
  state.lastBacktestRows = results.map((result) => ({
    name: result.name,
    count: result.stats.count,
    winRate: result.stats.winRate,
    avgR: result.stats.avgR,
    totalR: result.stats.totalR,
    maxDrawdown: result.curve.maxDrawdown,
    testAvgR: result.holdoutStats?.avgR,
    testCount: result.holdoutStats?.count,
  }));
  table.replaceChildren();
  for (const result of results) {
    const row = document.createElement('tr');
    if (result === best) row.classList.add('best');
    if (result.stats.count < backtestSettings.minTrades) row.classList.add('thin');

    const name = document.createElement('td');
    name.className = 'backtest-name';
    const title = document.createElement('strong');
    title.textContent = result.name;
    const detail = document.createElement('small');
    const holdout = result.holdoutStats;
    detail.textContent = holdout && holdout.count
      ? `${result.detail} · yeni veride ${holdout.avgR >= 0 ? '+' : ''}${fmt(holdout.avgR, 2)}R (${holdout.count} işlem)`
      : result.detail;
    name.append(title, detail);

    const trades = document.createElement('td');
    trades.textContent = String(result.stats.count);

    const win = document.createElement('td');
    win.textContent = result.stats.count ? `%${fmt(result.stats.winRate, 0)}` : '—';

    const average = document.createElement('td');
    average.className = result.stats.avgR > 0 ? 'up' : result.stats.avgR < 0 ? 'down' : '';
    average.textContent = result.stats.count ? `${result.stats.avgR >= 0 ? '+' : ''}${fmt(result.stats.avgR, 2)}R` : '—';

    const factor = document.createElement('td');
    factor.textContent = result.stats.count
      ? Number.isFinite(result.stats.profitFactor) ? fmt(result.stats.profitFactor, 2) : '∞'
      : '—';

    const drawdown = document.createElement('td');
    drawdown.className = 'down';
    drawdown.textContent = result.stats.count ? `−${fmt(result.curve.maxDrawdown, 1)}R` : '—';

    const note = sampleNote(result.stats.count);
    if (note) {
      const badge = document.createElement('em');
      badge.className = 'backtest-note';
      badge.textContent = note;
      name.append(badge);
    }

    row.append(name, trades, win, average, factor, drawdown);
    table.append(row);
  }
  const warnings = [];
  if (best.stats.count && best.stats.count < 30) warnings.push('örneklem az');
  if (best.holdoutStats?.count && best.holdoutStats.avgR <= 0) warnings.push('yeni veride tutmadı');
  if (best.sensitivity && !best.sensitivity.stable) warnings.push('komşu stop/hedef ayarlarında kırılgan');
  document.querySelector('#backtest-best').textContent = best.stats.count
    ? `En etkili: ${best.name} · ${best.stats.count} işlemde %${fmt(best.stats.winRate, 0)} isabet, işlem başına ${best.stats.avgR >= 0 ? '+' : ''}${fmt(best.stats.avgR, 2)}R (komisyon ve kayma düşük), toplam ${best.stats.totalR >= 0 ? '+' : ''}${fmt(best.stats.totalR, 1)}R, en derin düşüş −${fmt(best.curve.maxDrawdown, 1)}R${best.sensitivity ? `, komşu ayarlarda ${best.sensitivity.min >= 0 ? '+' : ''}${fmt(best.sensitivity.min, 2)}R ile ${best.sensitivity.max >= 0 ? '+' : ''}${fmt(best.sensitivity.max, 2)}R arası` : ''}${warnings.length ? ` · ${warnings.join(', ')}` : ''}.`
    : 'Bu aralıkta hiçbir sistem sinyal üretmedi.';
  renderCurve(best.curve.points);
}

/* A small running-R line, drawn from the trade list so a lucky start followed
   by a long slide is visible at a glance. */
function renderCurve(points) {
  const host = document.querySelector('#backtest-curve');
  if (!host) return;
  host.replaceChildren();
  if (!points || points.length < 2) return;
  const width = 320;
  const height = 46;
  const min = Math.min(0, ...points);
  const max = Math.max(0, ...points);
  const span = max - min || 1;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('class', 'backtest-curve-svg');
  svg.setAttribute('aria-label', 'Kümülatif R eğrisi');
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  line.setAttribute('points', points.map((value, index) => {
    const x = (index / (points.length - 1)) * width;
    const y = height - ((value - min) / span) * height;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' '));
  svg.append(line);
  host.append(svg);
}

function renderScan(rows, scanned, total) {
  const summary = document.querySelector('#backtest-summary');
  const table = document.querySelector('#backtest-table');
  table.replaceChildren();
  summary.textContent = `${scanned}/${total} sembol · ${intervalLabels[state.interval]}`;
  for (const row of rows) {
    const tr = document.createElement('tr');
    if (row.count < backtestSettings.minTrades) tr.classList.add('thin');
    const name = document.createElement('td');
    name.className = 'backtest-name';
    const title = document.createElement('strong');
    title.textContent = row.name;
    const detail = document.createElement('small');
    detail.textContent = `${row.symbols} sembol · etkin örnek ${row.effective ?? row.count}`;
    name.append(title, detail);
    const trades = document.createElement('td');
    trades.textContent = String(row.count);
    const win = document.createElement('td');
    win.textContent = row.count ? `%${fmt(row.winRate, 0)}` : '—';
    const average = document.createElement('td');
    average.className = row.avgR > 0 ? 'up' : row.avgR < 0 ? 'down' : '';
    average.textContent = row.count ? `${row.avgR >= 0 ? '+' : ''}${fmt(row.avgR, 2)}R` : '—';
    const totalCell = document.createElement('td');
    totalCell.textContent = row.count ? `${row.totalR >= 0 ? '+' : ''}${fmt(row.totalR, 1)}R` : '—';
    const drawdown = document.createElement('td');
    drawdown.textContent = '—';
    tr.append(name, trades, win, average, totalCell, drawdown);
    table.append(tr);
  }
  state.lastBacktestRows = rows.map((row) => ({
    name: row.name, count: row.count, winRate: row.winRate, avgR: row.avgR,
    totalR: row.totalR, maxDrawdown: 0, testAvgR: undefined, testCount: 0,
  }));
  const best = rows[0];
  document.querySelector('#backtest-best').textContent = best
    ? `Listede en iyi: ${best.name} · ${best.count} işlemde %${fmt(best.winRate, 0)} isabet, işlem başına ${best.avgR >= 0 ? '+' : ''}${fmt(best.avgR, 2)}R.`
    : 'Tarama sonuç vermedi.';
  renderCurve([]);
}

function rememberBacktest(results, bars, options = {}) {
  try {
    const best = results.find((item) => item.stats.count >= backtestSettings.minTrades && item.stats.avgR > 0);
    const store = loadBacktestStore();
    const entry = {
      best: best ? best.name : null,
      avgR: best ? Number(best.stats.avgR.toFixed(3)) : null,
      trades: best ? best.stats.count : 0,
      candles: bars.length,
      systems: Object.fromEntries(results.map((item) => [item.id, {
        count: item.stats.count,
        avgR: Number(item.stats.avgR.toFixed(3)),
        winRate: Number(item.stats.winRate.toFixed(1)),
        // Out-of-sample result, when the run was long enough for a split.
        ...(item.holdoutStats?.count ? {
          testCount: item.holdoutStats.count,
          testAvgR: Number(item.holdoutStats.avgR.toFixed(3)),
        } : {}),
      }])),
      at: Date.now(),
    };
    const symbol = options.symbol || state.symbol;
    const interval = options.interval || state.interval;
    const record = { ...entry, symbol, interval };
    if (!isValidBacktestRecord(record)) {
      if (!options.silent) setSupabaseState('Bu sonuç kaydedilemedi.', 'error');
      return;
    }
    store[`${symbol}|${interval}`] = entry;
    localStorage.setItem(backtestStoreKey, JSON.stringify(store));
    renderBacktestMemory();
    void pushRemoteBacktest(record, options.silent);
  } catch {
    /* the stored profile is a convenience, not a requirement */
  }
}

/* ── Supabase deposu ───────────────────────────────────────
   The learned profiles are the only state worth keeping, so they live in one
   Postgres table. Local storage stays the working copy: a missing URL, an
   offline machine or a failed request never blocks a backtest. Each device
   signs in anonymously, and Row Level Security ties every row to auth.uid(),
   so the publishable key alone reaches nothing and each device only sees and
   changes its own runs. */
/* One project serves every install, so its address and publishable key live in
   the app instead of a settings field. The key is public by design: rows are
   protected by auth.uid() and Row Level Security, not by hiding it. */
const supabaseProject = {
  url: 'https://kcpbggexmswqnvpvnvxy.supabase.co',
  key: 'sb_publishable_tsK8jhgcQsFcOviv7kgmmQ_j6ga-Wch',
};
const supabaseDeviceKey = 'piyasa:device';
const supabaseTable = 'backtest_runs';

function supabaseConfig() {
  return supabaseProject;
}

function supabaseDeviceId() {
  let device = localStorage.getItem(supabaseDeviceKey);
  if (!device) {
    device = window.crypto?.randomUUID
      ? window.crypto.randomUUID()
      : `device-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    localStorage.setItem(supabaseDeviceKey, device);
  }
  return device;
}

const supabaseAppLink = `${appLinkScheme}auth/callback`;
const supabaseSessionKey = 'piyasa:supabase-session';

function readSupabaseSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(supabaseSessionKey) || 'null');
    return saved?.access_token && saved?.refresh_token ? saved : null;
  } catch {
    return null;
  }
}

function writeSupabaseSession(session) {
  if (session) localStorage.setItem(supabaseSessionKey, JSON.stringify(session));
  else localStorage.removeItem(supabaseSessionKey);
}

function sessionFromAuth(payload, previous = {}) {
  const user = payload.user || {};
  return {
    access_token: payload.access_token,
    refresh_token: payload.refresh_token || previous.refresh_token,
    expires_at: Date.now() + (Number(payload.expires_in) || 3600) * 1000,
    user_id: user.id || previous.user_id || null,
    email: user.email || previous.email || null,
    anonymous: Boolean(user.is_anonymous ?? previous.anonymous ?? true),
  };
}

async function authRequest(path, body, token = null) {
  const config = supabaseConfig();
  if (!config) throw new Error('Supabase adresi girilmedi.');
  // Publishable and secret keys (sb_…) are opaque strings, not JWTs, so they
  // travel on the apikey header only; a legacy eyJ… key also authorises as a
  // bearer token.
  const keyAuth = config.key.startsWith('eyJ') ? { Authorization: `Bearer ${config.key}` } : {};
  const sessionAuth = token ? { Authorization: `Bearer ${token}` } : {};
  const response = await fetch(`${config.url}/auth/v1/${path}`, {
    method: 'POST',
    headers: { apikey: config.key, ...keyAuth, ...sessionAuth, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.msg || payload.error_description || payload.error_code || `Auth ${response.status}`);
  return payload;
}

async function sendEmailOtp(email) {
  // The mail link opens the app itself through its own scheme, so the browser
  // never stands between the click and the signed-in window.
  const redirect = encodeURIComponent(supabaseAppLink);
  await authRequest(`otp?redirect_to=${redirect}`, { email, create_user: true, gotrue_meta_security: {} });
}

async function authProfile(accessToken) {
  const config = supabaseConfig();
  const response = await fetch(`${config.url}/auth/v1/user`, {
    headers: { apikey: config.key, Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) throw new Error('Giriş doğrulanamadı; tekrar dene.');
  return response.json().catch(() => ({}));
}

async function adoptTokenSession(tokens) {
  const user = await authProfile(tokens.access_token);
  const session = sessionFromAuth({ ...tokens, user });
  await adoptSupabaseSession(session, `Giriş yapıldı · ${user.email || 'hesap'}.`);
}

async function adoptLinkUrl(url) {
  const kind = trustedLinkKind(url);
  const tokens = kind ? sessionFromLink(String(url || '')) : null;
  if (!tokens) {
    // A link in another shape is not adopted silently: another program could
    // hand the app a session, so it is only logged and ignored.
    if (url) recordDiagnostic('uyarı', 'Tanınmayan giriş bağlantısı yoksayıldı.');
    return false;
  }
  try {
    await adoptTokenSession(tokens);
    return true;
  } catch (error) {
    setAccountState(supabaseMessage(error), 'error');
    return false;
  }
}

/* A click on the mail link launches (or wakes) the app with the tokens as its
   argument, so the sign-in happens without copying anything. */
function watchAuthLink() {
  if (!invoke) return;
  window.__TAURI__?.event?.listen?.('auth-link', (event) => void adoptLinkUrl(event?.payload));
  Promise.resolve(invoke('take_auth_link'))
    .then((url) => (url ? adoptLinkUrl(url) : null))
    .catch(() => {});
}

async function adoptAddressSession() {
  const tokens = trustedLinkKind(window.location.href) ? sessionFromLink(window.location.href) : null;
  if (!tokens) return false;
  try {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  } catch {
    /* a locked-down webview may refuse; the tokens are adopted either way */
  }
  try {
    await adoptTokenSession(tokens);
    return true;
  } catch (error) {
    setAccountState(supabaseMessage(error), 'error');
    return false;
  }
}

/* Without a signed-in account a device gets its own anonymous user, and every
   row is checked against auth.uid(), so the public key alone reaches nothing. An
   email sign-in replaces that anonymous session and shares one pool with every
   other device signed into the same address. */
async function ensureSupabaseSession(force = false) {
  const current = readSupabaseSession();
  if (!force && current && current.expires_at - 60_000 > Date.now()) return current;
  if (current?.refresh_token) {
    try {
      const refreshed = await authRequest('token?grant_type=refresh_token', { refresh_token: current.refresh_token });
      const session = sessionFromAuth(refreshed, current);
      writeSupabaseSession(session);
      return session;
    } catch {
      const account = current && !current.anonymous;
      writeSupabaseSession(null);
      // Never slide an expired account session into a new anonymous one: that
      // would look signed in while writing to a different pool.
      if (account) throw new Error('Giriş süresi doldu; yeni bağlantı iste.');
    }
  }
  const created = await authRequest('signup', { data: {}, gotrue_meta_security: {} });
  if (!created?.access_token) throw new Error('Anonim oturum açılamadı.');
  const session = sessionFromAuth(created);
  writeSupabaseSession(session);
  return session;
}

/* Shown to the user, so the wording stays plain; the raw text goes to the
   console for whoever is debugging. */
function supabaseMessage(error) {
  const text = String(error?.message || error || '');
  console.warn('[supabase]', text);
  if (/anonymous_provider_disabled|Anonymous sign-ins are disabled/i.test(text)) {
    return 'Şu an bağlanamıyor; sonuçlar yalnız bu bilgisayarda tutulacak.';
  }
  if (/relation .* does not exist|Could not find the table/i.test(text)) {
    return 'Test sonuçları şu an kaydedilemiyor.';
  }
  if (/over_email_send_rate_limit|rate limit/i.test(text)) {
    return 'Çok sık istendi; birkaç dakika sonra tekrar dene.';
  }
  if (/already been used|already used|invalid or has expired|invalid claim/i.test(text)) {
    return 'Bağlantı zaten kullanılmış ya da süresi dolmuş; yeni bağlantı iste.';
  }
  if (/otp_expired|token has expired|expired/i.test(text)) {
    return 'Bağlantının süresi doldu; yeni bağlantı iste.';
  }
  if (/Email not confirmed|Signups not allowed/i.test(text)) {
    return 'Bu e-posta ile giriş yapılamadı.';
  }
  if (/\(401\)|JWT|invalid claim/i.test(text)) {
    return 'Giriş doğrulanamadı; tekrar dene.';
  }
  return text || 'Bağlantı kurulamadı.';
}

async function supabaseRequest(path, options = {}) {
  const config = supabaseConfig();
  if (!config) throw new Error('Supabase adresi girilmedi.');
  const send = async (session) => fetch(`${config.url}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: config.key,
      Authorization: `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  let response = await send(await ensureSupabaseSession());
  if (response.status === 401) response = await send(await ensureSupabaseSession(true));
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Supabase ${response.status}${detail ? ` · ${detail.slice(0, 140)}` : ''}`);
  }
  return response;
}

function setAccountState(text, tone = '') {
  const element = document.querySelector('#supabase-account');
  if (!element) return;
  element.className = `key-state ${tone}`.trim();
  const label = element.lastElementChild;
  if (label) label.textContent = text;
}

function renderSupabaseAccount() {
  const session = readSupabaseSession();
  if (!session) {
    setAccountState('Giriş yapılmadı.');
  } else if (session.anonymous) {
    setAccountState('Giriş yapılmadı · sonuçlar yalnız bu bilgisayarda.', 'ready');
  } else {
    setAccountState(`Giriş yapıldı · ${session.email || 'hesap'}`, 'ready');
  }
}

async function adoptSupabaseSession(session, message) {
  writeSupabaseSession(session);
  // A device pool and an account pool are different owners, so the local copy is
  // rebuilt from the new owner instead of mixing two sets of rows.
  localStorage.removeItem(backtestStoreKey);
  renderBacktestMemory();
  renderSupabaseAccount();
  setSupabaseState('Sonuçlar güncelleniyor…');
  await refreshRemoteBacktest(true);
  if (message) setSupabaseState(message, 'ready');
  renderSupabaseAccount();
}

async function sendOtpCode() {
  const emailInput = document.querySelector('#supabase-email');
  const email = String(emailInput?.value || '').trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    setAccountState('Geçerli bir e-posta adresi gir.', 'error');
    return;
  }
  setAccountState('Bağlantı gönderiliyor…');
  try {
    await sendEmailOtp(email);
    setAccountState(`Bağlantı gönderildi · ${email}. E-postandaki bağlantıya tıkla.`, 'ready');
  } catch (error) {
    setAccountState(supabaseMessage(error), 'error');
  }
}

async function signOutSupabase() {
  const session = readSupabaseSession();
  setAccountState('Çıkış yapılıyor…');
  if (session && !session.anonymous) {
    try {
      await authRequest('logout', {}, session.access_token);
    } catch {
      /* the local sign-out still goes through */
    }
  }
  await adoptSupabaseSession(null, 'Çıkış yapıldı; sonuçlar yalnız bu bilgisayarda.');
}

function setSupabaseState(text, tone = '') {
  const element = document.querySelector('#supabase-state');
  if (!element) return;
  element.className = `key-state ${tone}`.trim();
  const label = element.lastElementChild;
  if (label) label.textContent = text;
}

/* ── Tanılama ────────────────────────────────────────────
   The window keeps the last failures and warnings, shows them in Settings and
   appends them to a log file next to the app, so a problem can be read without
   opening developer tools. */
const diagnosticsKey = 'piyasa:diagnostics';
const diagnosticsLimit = 200;

function readDiagnostics() {
  try {
    const list = JSON.parse(localStorage.getItem(diagnosticsKey) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function describeReason(reason) {
  if (!reason) return 'Bilinmeyen hata';
  if (typeof reason === 'string') return reason;
  return reason.message || reason.name || String(reason);
}

function recordDiagnostic(kind, text) {
  const line = String(text || '').slice(0, 400);
  if (!line) return;
  try {
    const list = readDiagnostics().slice(-(diagnosticsLimit - 1));
    list.push({ at: Date.now(), kind, text: line });
    localStorage.setItem(diagnosticsKey, JSON.stringify(list));
  } catch {
    /* logging never breaks the app */
  }
  renderDiagnostics();
  if (invoke) {
    void invoke('write_diagnostic', {
      line: `${new Date().toISOString()} [${kind}] ${line}`,
    }).catch(() => {});
  }
}

function renderDiagnostics() {
  const list = document.querySelector('#diagnostic-list');
  if (!list) return;
  const entries = readDiagnostics().slice(-10).reverse();
  list.replaceChildren();
  if (!entries.length) {
    const empty = document.createElement('li');
    empty.className = 'settings-hint';
    empty.textContent = 'Henüz kayıt yok.';
    list.append(empty);
    return;
  }
  for (const entry of entries) {
    const item = document.createElement('li');
    const time = new Date(entry.at).toLocaleTimeString('tr-TR', {
      timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
    item.textContent = `${time} · ${entry.text}`;
    list.append(item);
  }
}

function copyDiagnostics() {
  const text = readDiagnostics()
    .map((entry) => `${new Date(entry.at).toISOString()} [${entry.kind}] ${entry.text}`)
    .join('\n');
  if (!text) return;
  void navigator.clipboard?.writeText(text).catch(() => {});
  setDiagnosticNote('Kopyalandı.');
}

function clearDiagnostics() {
  localStorage.removeItem(diagnosticsKey);
  renderDiagnostics();
  setDiagnosticNote('Temizlendi.');
}

function setDiagnosticNote(text) {
  const note = document.querySelector('#diagnostic-note');
  if (note) note.textContent = text;
}

function installDiagnostics() {
  window.addEventListener('error', (event) => recordDiagnostic('hata', describeReason(event.error) || event.message));
  window.addEventListener('unhandledrejection', (event) => recordDiagnostic('hata', describeReason(event.reason)));
  const originalWarn = console.warn.bind(console);
  console.warn = (...args) => {
    recordDiagnostic('uyarı', args.map((item) => (typeof item === 'string' ? item : describeReason(item))).join(' '));
    originalWarn(...args);
  };
  renderDiagnostics();
}

async function pullRemoteBacktest() {
  setSupabaseState('Sonuçlar güncelleniyor…');
  try {
    const response = await supabaseRequest(`${supabaseTable}?select=symbol,interval,best,avg_r,trades,candles,systems,tested_at,device`);
    const rows = await response.json();
    const list = Array.isArray(rows) ? rows : [];
    // Everyone's rows feed the learned weights; the per-symbol copy below stays
    // local and keeps the newest run for the panel.
    try {
      const shared = list
        .filter((row) => row && row.systems && row.symbol && row.interval)
        .map((row) => ({
          symbol: row.symbol,
          interval: row.interval,
          systems: row.systems,
          at: row.tested_at ? Date.parse(row.tested_at) : 0,
          device: row.device || null,
        }))
        .sort((a, b) => b.at - a.at)
        .slice(0, 500);
      localStorage.setItem(globalRunsKey, JSON.stringify(shared));
    } catch {
      /* the shared copy is an optimisation */
    }
    const store = loadBacktestStore();
    let merged = 0;
    for (const row of Array.isArray(rows) ? rows : []) {
      if (!row?.symbol || !row?.interval) continue;
      const key = `${row.symbol}|${row.interval}`;
      const at = row.tested_at ? Date.parse(row.tested_at) : 0;
      const local = store[key];
      if (local && Number.isFinite(local.at) && local.at >= at) continue;
      const entry = {
        best: row.best ?? null,
        avgR: row.avg_r === null || row.avg_r === undefined ? null : Number(row.avg_r),
        trades: Number(row.trades),
        candles: Number(row.candles),
        systems: row.systems || {},
        at: Number.isFinite(at) ? at : Date.now(),
      };
      if (!isValidBacktestRecord({ ...entry, symbol: row.symbol, interval: row.interval })) continue;
      store[key] = entry;
      merged += 1;
    }
    localStorage.setItem(backtestStoreKey, JSON.stringify(store));
    renderBacktestMemory();
    setSupabaseState(merged ? `${merged} sonuç güncellendi.` : 'Her şey güncel.', 'ready');
    return true;
  } catch (error) {
    setSupabaseState(supabaseMessage(error), 'error');
    return false;
  }
}

/* The shared records are pulled when a panel opens, when the window becomes
   active again and on a timer, so a machine picks up another device's newer
   runs by itself. Requests are spaced out: one pull in flight at a time and at
   most one every two minutes, so switching windows cannot flood the project. */
const remotePullGapMs = 120_000;
const remotePullIntervalMs = 300_000;
let supabasePullPromise = null;
let lastRemotePullAt = 0;

function refreshRemoteBacktest(force = false) {
  if (supabasePullPromise) return supabasePullPromise;
  if (!force && Date.now() - lastRemotePullAt < remotePullGapMs) return Promise.resolve(false);
  lastRemotePullAt = Date.now();
  supabasePullPromise = pullRemoteBacktest().finally(() => { supabasePullPromise = null; });
  return supabasePullPromise;
}

function watchRemoteRefresh() {
  window.addEventListener('focus', () => void refreshRemoteBacktest());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void refreshRemoteBacktest();
  });
  window.setInterval(() => {
    if (document.visibilityState === 'visible') void refreshRemoteBacktest();
  }, remotePullIntervalMs);
}

async function pushRemoteBacktest(entry, silent = false) {
  if (!isValidBacktestRecord(entry)) {
    if (!silent) setSupabaseState('Bu sonuç kaydedilmedi.', 'error');
    return;
  }
  if (!silent) setSupabaseState('Kaydediliyor…');
  try {
    await supabaseRequest(`${supabaseTable}?on_conflict=user_id,symbol,interval`, {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{
        device: supabaseDeviceId(),
        symbol: entry.symbol,
        interval: entry.interval,
        best: entry.best,
        avg_r: entry.avgR,
        trades: entry.trades,
        candles: entry.candles,
        systems: entry.systems,
        tested_at: new Date(entry.at).toISOString(),
      }]),
    });
    lastRemotePullAt = Date.now();
    if (!silent) setSupabaseState(`Kaydedildi · ${entry.symbol} ${intervalLabels[entry.interval] || entry.interval}.`, 'ready');
  } catch (error) {
    if (!silent) setSupabaseState(supabaseMessage(error), 'error');
  }
}


/* ── Sinyal günlüğü ──────────────────────────────────────
   The score is an opinion until it is measured. Every new AL/SAT is written to
   the shared log, then judged after a fixed number of candles, so the panel can
   show how often the signal was right instead of only how strong it looked. */
const signalTable = 'signal_log';
const signalJournalKey = 'piyasa:signals-open';
const signalHorizonBars = 12;
const signalRepeatMs = 30 * 60_000;
const lastSignalAt = {};
// The journal needs its table; until the SQL is run the app stays quiet about it
// instead of writing one failure per candle.
let signalJournalMissing = false;

function readOpenSignals() {
  try {
    const list = JSON.parse(localStorage.getItem(signalJournalKey) || '[]');
    return Array.isArray(list) ? list.filter((item) => item && item.id) : [];
  } catch {
    return [];
  }
}

function writeOpenSignals(list) {
  try {
    localStorage.setItem(signalJournalKey, JSON.stringify((list || []).slice(-50)));
  } catch {
    /* the journal is a convenience */
  }
}

function maybeLogSignal(action, analysis, confidence) {
  const bar = state.currentBar;
  if (!state.live || !bar || !analysis) return;
  const key = `${state.symbol}|${state.interval}`;
  const previous = lastSignalAt[key];
  if (previous && previous.direction === action && Date.now() - previous.at < signalRepeatMs) return;
  lastSignalAt[key] = { direction: action, at: Date.now() };
  void sendSignal(bar, action, analysis, confidence);
}

async function sendSignal(bar, action, analysis, confidence) {
  if (signalJournalMissing) return;
  const atr = atrSeries(state.candles, backtestSettings.atrPeriod).at(-1);
  const risk = Number.isFinite(atr) && atr > 0 ? atr : bar.close * 0.005;
  const setups = Object.fromEntries(
    (analysis.factors || [])
      .filter((factor) => factor.direction !== 'neutral')
      .slice(0, 20)
      .map((factor, index) => [`${index}`, {
        text: String(factor.text || '').slice(0, 80),
        direction: factor.direction,
        weight: Number(factor.weight) || 1,
      }]),
  );
  try {
    const response = await supabaseRequest(`${signalTable}?select=id`, {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify([{
        device: supabaseDeviceId(),
        symbol: state.symbol,
        interval: state.interval,
        direction: action,
        score: Math.max(0, Math.min(100, Math.round(Number(confidence) || 0))),
        price: bar.close,
        risk,
        setups,
      }]),
    });
    const rows = await response.json().catch(() => []);
    const id = Array.isArray(rows) ? rows[0]?.id : null;
    if (id) {
      const open = readOpenSignals();
      open.push({
        id,
        symbol: state.symbol,
        interval: state.interval,
        direction: action,
        price: bar.close,
        risk,
        bars: 0,
        at: bar.time,
        // What the history fetch needs when the signal is scored later.
        chartSymbol: state.socketSymbol || selectedMarket()?.chartSymbol || state.symbol,
        source: state.source === 'tv' ? 'bybit' : state.source,
      });
      writeOpenSignals(open);
    }
    void notifySignal(action, analysis, confidence);
  } catch (error) {
    const text = describeReason(error);
    if (/PGRST205|Could not find the table|does not exist/i.test(text)) {
      signalJournalMissing = true;
      recordDiagnostic('uyarı', 'Sinyal günlüğü tablosu yok; supabase/signal-log.sql çalıştırılmalı.');
      return;
    }
    recordDiagnostic('hata', `Sinyal kaydedilemedi: ${text}`);
  }
}

/* The judgement uses the candles the app itself watched, so a signal is scored
   only while its symbol stays on screen. */
function evaluateOpenSignals(bar) {
  const open = readOpenSignals();
  if (!open.length) return;
  const remaining = [];
  let touched = false;
  for (const item of open) {
    if (item.symbol !== state.symbol || item.interval !== state.interval || bar.time <= item.at) {
      remaining.push(item);
      continue;
    }
    touched = true;
    const bars = (item.bars || 0) + 1;
    if (bars < signalHorizonBars) {
      remaining.push({ ...item, bars });
      continue;
    }
    const move = item.direction === 'BUY' ? bar.close - item.price : item.price - bar.close;
    const r = item.risk > 0 ? move / item.risk : 0;
    void finishSignal(item.id, bars, r);
  }
  if (touched) writeOpenSignals(remaining);
}

async function finishSignal(id, bars, r) {
  try {
    await supabaseRequest(`${signalTable}?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        bars_seen: Math.max(0, Math.min(1000, bars)),
        outcome: r > 0.05 ? 'win' : r < -0.05 ? 'loss' : 'flat',
        outcome_r: Math.round(Math.max(-100, Math.min(100, r)) * 100) / 100,
      }),
    });
    void renderSignalAccuracy();
  } catch (error) {
    recordDiagnostic('hata', `Sinyal sonucu yazılamadı: ${describeReason(error)}`);
  }
}

async function renderSignalAccuracy() {
  const element = document.querySelector('#signal-accuracy');
  if (!element) return;
  try {
    const response = await supabaseRequest(`${signalTable}?select=direction,outcome,outcome_r&outcome=not.is.null&order=opened_at.desc&limit=500`);
    const rows = await response.json().catch(() => []);
    const list = Array.isArray(rows) ? rows : [];
    if (!list.length) {
      element.textContent = 'Sinyal isabeti: ölçülmüş sinyal yok.';
      return;
    }
    const wins = list.filter((row) => row.outcome === 'win').length;
    const averageR = list.reduce((sum, row) => sum + (Number(row.outcome_r) || 0), 0) / list.length;
    element.textContent = `Sinyal isabeti: ${wins}/${list.length} (%${Math.round((wins / list.length) * 100)}) · sinyal başına ${averageR >= 0 ? '+' : ''}${fmt(averageR, 2)}R.`;
  } catch {
    element.textContent = 'Sinyal isabeti şu an okunamıyor.';
  }
}

/* A new signal is only useful if it reaches the user while they are elsewhere. */
const signalNoticeGapMs = 10 * 60_000;
const lastNoticeAt = {};

async function notifySignal(action, analysis, confidence) {
  if (!invoke) return;
  const key = `${state.symbol}|${state.interval}|${action}`;
  if (Date.now() - (lastNoticeAt[key] || 0) < signalNoticeGapMs) return;
  lastNoticeAt[key] = Date.now();
  try {
    const { isPermissionGranted, requestPermission, sendNotification } = await import('@tauri-apps/plugin-notification');
    let granted = await isPermissionGranted();
    if (!granted) granted = (await requestPermission()) === 'granted';
    if (!granted) return;
    sendNotification({
      title: `${state.symbol} · ${action === 'BUY' ? 'AL' : 'SAT'} sinyali`,
      body: `${intervalLabels[state.interval]} · puan ${Math.round(Number(confidence) || 0)} · ${analysis.label || 'kurulumlar uyumlu'}`,
    });
  } catch (error) {
    recordDiagnostic('uyarı', `Bildirim gönderilemedi: ${describeReason(error)}`);
  }
}

/* ── İşlem planı ─────────────────────────────────────────
   The signal says which way; the plan says where the stop and target sit and
   how many units a fixed risk buys. */
const planStoreKey = 'piyasa:plan';

function readPlanSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(planStoreKey) || '{}');
    return {
      account: Number(saved.account) > 0 ? Number(saved.account) : 10000,
      risk: Number(saved.risk) > 0 ? Number(saved.risk) : 1,
    };
  } catch {
    return { account: 10000, risk: 1 };
  }
}

function writePlanSettings(next) {
  localStorage.setItem(planStoreKey, JSON.stringify({ ...readPlanSettings(), ...next }));
}

function planRow(label, value, tone = '') {
  const row = document.createElement('div');
  row.className = 'trade-plan-row';
  const name = document.createElement('span');
  name.textContent = label;
  const amount = document.createElement('strong');
  amount.textContent = value;
  if (tone) amount.className = tone;
  row.append(name, amount);
  return row;
}

function renderTradePlan(action, confidence) {
  const host = document.querySelector('#trade-plan');
  if (!host) return;
  const bar = state.currentBar;
  const atr = state.candles.length ? atrSeries(state.candles, backtestSettings.atrPeriod).at(-1) : null;
  if (action === 'HOLD' || !state.live || !bar || !Number.isFinite(atr) || atr <= 0) {
    host.hidden = true;
    state.lastTradePlan = null;
    return;
  }
  const settings = readPlanSettings();
  const risk = atr * backtestSettings.stopAtr;
  const entry = bar.close;
  const stop = action === 'BUY' ? entry - risk : entry + risk;
  const target = action === 'BUY' ? entry + risk * backtestSettings.rewardRatio : entry - risk * backtestSettings.rewardRatio;
  const units = risk > 0 ? (settings.account * (settings.risk / 100)) / risk : 0;
  const digits = entry >= 1000 ? 2 : entry >= 1 ? 3 : 6;

  host.hidden = false;
  host.replaceChildren();
  const heading = document.createElement('div');
  heading.className = 'trade-plan-head';
  heading.textContent = `İşlem planı · puan ${Math.round(Number(confidence) || 0)}`;
  state.lastTradePlan = {
    direction: action === 'BUY' ? 'AL' : 'SAT',
    entry: Number(entry.toFixed(6)),
    stop: Number(stop.toFixed(6)),
    target: Number(target.toFixed(6)),
    riskPercent: settings.risk,
    units: Number(units.toFixed(4)),
  };
  host.append(
    heading,
    planRow('Yön', action === 'BUY' ? 'AL' : 'SAT', action === 'BUY' ? 'up' : 'down'),
    planRow('Giriş', fmt(entry, digits)),
    planRow('Stop', fmt(stop, digits), 'down'),
    planRow('Hedef', fmt(target, digits), 'up'),
  );
  const size = document.createElement('div');
  size.className = 'trade-plan-size';
  const riskMoney = settings.account * (settings.risk / 100);
  size.textContent = `Risk %${fmt(settings.risk, 1)} = ${fmt(riskMoney, 0)} birim · ${fmt(units, units >= 1 ? 2 : 4)} adet`;
  host.append(size);

  const controls = document.createElement('div');
  controls.className = 'trade-plan-controls';
  for (const [key, label, value, step] of [['account', 'Hesap', settings.account, 100], ['risk', 'Risk %', settings.risk, 0.1]]) {
    const wrapper = document.createElement('label');
    wrapper.textContent = label;
    const input = document.createElement('input');
    input.type = 'number';
    input.step = String(step);
    input.min = '0';
    input.value = String(value);
    input.addEventListener('change', () => {
      writePlanSettings({ [key]: Number(input.value) });
      renderTradePlan(action, confidence);
    });
    wrapper.append(input);
    controls.append(wrapper);
  }
  host.append(controls);
}

/* ── Fiyat uyarıları ────────────────────────────────────── */
const alertStoreKey = 'piyasa:alerts';

function readAlerts() {
  try {
    const list = JSON.parse(localStorage.getItem(alertStoreKey) || '[]');
    return Array.isArray(list) ? list.filter((item) => item && Number.isFinite(item.price)) : [];
  } catch {
    return [];
  }
}

function writeAlerts(list) {
  localStorage.setItem(alertStoreKey, JSON.stringify(list.slice(-50)));
}

function renderAlerts() {
  const host = document.querySelector('#alert-list');
  if (!host) return;
  const alerts = readAlerts();
  host.replaceChildren();
  if (!alerts.length) {
    const empty = document.createElement('li');
    empty.className = 'settings-hint';
    empty.textContent = 'Henüz uyarı yok.';
    host.append(empty);
    return;
  }
  for (const alert of alerts) {
    const item = document.createElement('li');
    item.textContent = `${alert.symbol} · ${alert.direction === 'up' ? 'üstüne' : 'altına'} ${fmt(alert.price, alert.price >= 1000 ? 2 : 4)}`;
    host.append(item);
  }
}

function addPriceAlert() {
  const input = document.querySelector('#alert-price');
  const price = Number(input?.value);
  const bar = state.currentBar;
  if (!Number.isFinite(price) || price <= 0 || !bar) {
    recordDiagnostic('uyarı', 'Fiyat uyarısı için geçerli bir fiyat ve canlı fiyat gerekir.');
    return;
  }
  const alerts = readAlerts();
  alerts.push({
    symbol: state.symbol,
    price,
    direction: price >= bar.close ? 'up' : 'down',
    at: Date.now(),
  });
  writeAlerts(alerts);
  if (input) input.value = '';
  renderAlerts();
}

function clearAlerts() {
  writeAlerts([]);
  renderAlerts();
}

function checkPriceAlerts(bar) {
  const alerts = readAlerts();
  if (!alerts.length) return;
  const remaining = [];
  let changed = false;
  for (const alert of alerts) {
    if (alert.symbol !== state.symbol) {
      remaining.push(alert);
      continue;
    }
    const hit = alert.direction === 'up' ? bar.high >= alert.price : bar.low <= alert.price;
    if (!hit) {
      remaining.push(alert);
      continue;
    }
    changed = true;
    void notifyAlert(alert);
  }
  if (changed) {
    writeAlerts(remaining);
    renderAlerts();
  }
}

async function notifyAlert(alert) {
  if (!invoke) return;
  try {
    const { isPermissionGranted, requestPermission, sendNotification } = await import('@tauri-apps/plugin-notification');
    let granted = await isPermissionGranted();
    if (!granted) granted = (await requestPermission()) === 'granted';
    if (!granted) return;
    sendNotification({
      title: `${alert.symbol} fiyat uyarısı`,
      body: `${alert.direction === 'up' ? 'Üstüne' : 'Altına'} geldi: ${fmt(alert.price, alert.price >= 1000 ? 2 : 4)}`,
    });
  } catch (error) {
    recordDiagnostic('uyarı', `Uyarı gönderilemedi: ${describeReason(error)}`);
  }
}

/* ── Yöntem ve yerel temizlik ──────────────────────────── */
function renderMethod() {
  const host = document.querySelector('#method-weights');
  const note = document.querySelector('#method-shared');
  if (!host) return;
  const names = Object.fromEntries(backtestSystems.map((system) => [system.id, system.name]));
  const weights = Object.entries(learnedWeights()).sort((a, b) => b[1] - a[1]);
  host.replaceChildren();
  if (!weights.length) {
    const empty = document.createElement('li');
    empty.textContent = 'Henüz öğrenilmiş ağırlık yok; tüm kurulumlar 1,00 ile sayılıyor.';
    host.append(empty);
  }
  for (const [id, weight] of weights) {
    const item = document.createElement('li');
    item.textContent = `${names[id] || id} · ${fmt(weight, 2)}`;
    host.append(item);
  }
  if (note) {
    const shared = readGlobalRuns();
    const devices = new Set(shared.map((row) => row.device).filter(Boolean));
    note.textContent = shared.length
      ? `${shared.length} paylaşılan test kaydı · ${devices.size || 1} cihaz kullanılıyor.`
      : 'Ortak havuz boş; şimdilik yalnız bu bilgisayarın kayıtları kullanılıyor.';
  }
}

function clearLocalData() {
  if (!window.confirm('Bu bilgisayardaki test profilleri, açık sinyaller, uyarılar ve tanılama kayıtları silinsin mi?')) return;
  ['piyasa:backtest', 'piyasa:signals-open', 'piyasa:alerts', 'piyasa:diagnostics', 'piyasa:global-runs', 'piyasa:plan']
    .forEach((key) => localStorage.removeItem(key));
  window.location.reload();
}

/* ── CSV ────────────────────────────────── */
function downloadCsv(name, rows) {
  const text = rows.map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
  const blob = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportBacktestCsv() {
  const rows = state.lastBacktestRows || [];
  if (!rows.length) return;
  downloadCsv(`piyasa-test-${state.symbol}-${state.interval}.csv`, [
    ['Kurulum', 'İşlem', 'İsabet %', 'Ortalama R', 'Toplam R', 'En derin düşüş R', 'Yeni veri R', 'Yeni veri işlem'],
    ...rows.map((row) => [
      row.name, row.count, fmt(row.winRate, 1), fmt(row.avgR, 2),
      fmt(row.totalR, 1), fmt(row.maxDrawdown, 1),
      Number.isFinite(row.testAvgR) ? fmt(row.testAvgR, 2) : '', row.testCount || '',
    ]),
  ]);
}

async function exportSignalCsv() {
  try {
    const response = await supabaseRequest(`${signalTable}?select=symbol,interval,direction,score,price,risk,opened_at,bars_seen,outcome,outcome_r&order=opened_at.desc&limit=1000`);
    const rows = await response.json();
    const list = Array.isArray(rows) ? rows : [];
    if (!list.length) return;
    downloadCsv('piyasa-sinyaller.csv', [
      ['Sembol', 'Aralık', 'Yön', 'Puan', 'Fiyat', 'Risk', 'Zaman', 'Mum', 'Sonuç', 'R'],
      ...list.map((row) => [row.symbol, row.interval, row.direction, row.score, row.price, row.risk, row.opened_at, row.bars_seen, row.outcome || '', row.outcome_r ?? '']),
    ]);
  } catch (error) {
    recordDiagnostic('hata', `Sinyaller indirilemedi: ${describeReason(error)}`);
  }
}

/* ── Küçük pencere ─────────────────────────── */
function openMiniWindow() {
  if (!invoke) return;
  void invoke('open_mini').catch((error) => recordDiagnostic('uyarı', describeReason(error)));
}

/* ── Sinyal sonucunu geriye dönük tamamlama ── */
const intervalMs = { '1m': 60e3, '3m': 180e3, '5m': 300e3, '15m': 900e3, '30m': 1800e3, '1h': 3600e3, '4h': 14400e3, '1d': 86400e3 };

async function backfillOpenSignals() {
  const open = readOpenSignals();
  if (!open.length || !supabaseConfig()) return;
  const remaining = [];
  for (const item of open) {
    const due = Date.now() / 1000 >= item.at + signalHorizonBars * (intervalMs[item.interval] || 0);
    if (!due || !item.chartSymbol) {
      remaining.push(item);
      continue;
    }
    try {
      let bars;
      if (invoke && item.source && item.source !== 'yahoo') {
        const rows = await invoke('fetch_history', { source: item.source, symbol: escapeSymbol(item.chartSymbol), interval: item.interval, limit: 500 });
        bars = rows.map(normalizeCandle);
      } else if (!invoke && item.source && item.source !== 'yahoo') {
        bars = await fetchHistoryInBrowser(item.source, item.chartSymbol, item.interval, 500);
      } else {
        remaining.push(item);
        continue;
      }
      const after = bars.filter((bar) => Number.isFinite(bar.time) && bar.time > item.at);
      if (after.length < signalHorizonBars) {
        remaining.push(item);
        continue;
      }
      const exit = after[signalHorizonBars - 1].close;
      const move = item.direction === 'BUY' ? exit - item.price : item.price - exit;
      await finishSignal(item.id, signalHorizonBars, item.risk > 0 ? move / item.risk : 0);
    } catch {
      remaining.push(item);
    }
  }
  writeOpenSignals(remaining);
  void renderSignalAccuracy();
}

/* A learned record can be wrong for good (a symbol changed character, a run
   used bad data), so it can be thrown away on every device at once. */
async function deleteRemoteBacktest(symbol, interval) {
  await supabaseRequest(
    `${supabaseTable}?symbol=eq.${encodeURIComponent(symbol)}&interval=eq.${encodeURIComponent(interval)}`,
    { method: 'DELETE', headers: { Prefer: 'return=minimal' } },
  );
}

async function resetBacktestRecord() {
  if (!state.symbol || !state.interval) return;
  const label = `${state.symbol} ${intervalLabels[state.interval] || state.interval}`;
  if (!window.confirm(`${label} için kayıtlı test sonucu silinsin mi?`)) return;
  const store = loadBacktestStore();
  delete store[`${state.symbol}|${state.interval}`];
  localStorage.setItem(backtestStoreKey, JSON.stringify(store));
  renderBacktestMemory();
  setSupabaseState('Kayıt siliniyor…');
  try {
    await deleteRemoteBacktest(state.symbol, state.interval);
    setSupabaseState('Kayıt silindi.', 'ready');
  } catch (error) {
    setSupabaseState(supabaseMessage(error), 'error');
  }
}

function renderBacktestMemory() {
  const element = document.querySelector('#backtest-memory');
  if (!element || !state.symbol) return;
  const entry = loadBacktestStore()[`${state.symbol}|${state.interval}`] || null;
  element.textContent = entry?.best
    ? `Kayıtlı sonuç: ${entry.best} · ${entry.trades} işlem · ${entry.avgR >= 0 ? '+' : ''}${fmt(entry.avgR, 2)}R · ${entry.candles} mum · canlı puana ağırlık veriyor.`
    : 'Bu sembol için henüz kayıt yok; test çalıştırınca ağırlıklar öğrenilir.';
}

function renderConfluences(factors) {
  ui.confluences.replaceChildren();
  for (const factor of factors) {
    const row = document.createElement('div');
    row.className = `confluence-row ${factor.direction}`;
    const dot = document.createElement('i'); dot.className = 'confluence-dot';
    const text = document.createElement('span'); text.textContent = factor.text;
    row.append(dot, text);
    if (factor.direction !== 'neutral' && Number.isFinite(factor.weight) && Math.abs(factor.weight - 1) >= 0.05) {
      const weight = document.createElement('em');
      weight.className = 'confluence-weight';
      weight.textContent = `×${fmt(factor.weight, 2)}`;
      row.append(weight);
    }
    ui.confluences.append(row);
  }
}

function updateLiveTimes() {
  const now = new Date();
  const time = now.toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  ui.update.textContent = `Canlı · ${time}`;
}

function updateClock() {
  document.querySelector('#local-clock').textContent = new Date().toLocaleTimeString('tr-TR', {
    timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  renderMarketSession(selectedMarket());
}

function closeUpdateDialog() {
  if (ui.updateDialog.open) ui.updateDialog.close();
}

async function checkForUpdates(silent = false) {
  if (!invoke || !ui.updateButton || ui.updateButton.disabled) return;
  const label = document.querySelector('#update-button-label');
  ui.updateButton.disabled = true;
  label.textContent = 'Denetleniyor';
  try {
    const update = await check();
    if (!update) {
      ui.updateButton.title = 'Uygulama güncel';
      if (!silent) {
        state.pendingUpdate = null;
        ui.updateVersion.textContent = '';
        ui.updateNotes.textContent = '';
        ui.installUpdate.hidden = true;
        ui.updateMessage.textContent = 'Bu uygulama sürümü için yeni bir güncelleme yok.';
        ui.updateDialog.showModal();
      }
      return;
    }
    state.pendingUpdate = update;
    ui.updateButton.title = `Yeni sürüm bulundu: ${update.version}`;
    ui.updateVersion.textContent = `Yeni sürüm · ${update.version}`;
    ui.updateNotes.textContent = update.body || 'Bu sürüm için yayın notu eklenmemiş.';
    ui.updateMessage.textContent = 'Yeni sürüm GitHub üzerinden doğrulanıp güvenli biçimde kurulabilir.';
    ui.installUpdate.hidden = false;
    ui.installUpdate.disabled = false;
    ui.installUpdate.textContent = 'İndir ve kur';
    ui.updateDialog.showModal();
  } catch (error) {
    ui.updateButton.title = 'Güncelleme bilgisi alınamadı';
    if (!silent) {
      state.pendingUpdate = null;
      ui.updateVersion.textContent = '';
      ui.updateNotes.textContent = '';
      ui.installUpdate.hidden = true;
      ui.updateMessage.textContent = `GitHub güncellemesi denetlenemedi: ${String(error || 'Bağlantı hatası')}`;
      ui.updateDialog.showModal();
    }
  } finally {
    label.textContent = 'Güncelle';
    ui.updateButton.disabled = false;
  }
}

async function installPendingUpdate() {
  const update = state.pendingUpdate;
  if (!update || ui.installUpdate.disabled) return;
  ui.installUpdate.disabled = true;
  ui.installUpdate.textContent = 'İndiriliyor…';
  ui.updateMessage.textContent = 'İmzalı güncelleme indiriliyor…';
  let downloaded = 0;
  let contentLength = 0;
  try {
    await update.downloadAndInstall((event) => {
      if (event.event === 'Started') {
        contentLength = event.data.contentLength || 0;
      } else if (event.event === 'Progress') {
        downloaded += event.data.chunkLength;
        const percent = contentLength ? ` · ${Math.min(100, Math.round(downloaded * 100 / contentLength))}%` : '';
        ui.installUpdate.textContent = `İndiriliyor${percent}`;
      } else if (event.event === 'Finished') {
        ui.updateMessage.textContent = 'Kurulum tamamlandı; uygulama yeniden başlatılıyor…';
      }
    });
    await relaunch();
  } catch (error) {
    ui.updateMessage.textContent = `Güncelleme kurulamadı: ${String(error || 'Kurulum hatası')}`;
    ui.installUpdate.disabled = false;
    ui.installUpdate.textContent = 'Yeniden dene';
  }
}

function handleCrosshair(param) {
  if (!param?.seriesData) return;
  const bar = param.seriesData.get(candleSeries);
  if (!bar) return;
  const precision = getPrecision(state.symbol);
  ui.chartPriceMeta.textContent = `O ${fmt(bar.open, precision)}   Y ${fmt(bar.high, precision)}   D ${fmt(bar.low, precision)}   K ${fmt(bar.close, precision)}`;
}

async function runAiAnalysis() {
  if (!state.live || !state.lastAnalysis || !state.aiReady || state.aiBusy) return;
  state.aiBusy = true;
  ui.runAi.disabled = true;
  ui.runAi.classList.add('loading');
  ui.aiResponse.textContent = `${ui.model.value} canlı mumları inceliyor…`;
  const market = selectedMarket();
  // The SEPA trend template needs daily bars, which are fetched once and cached.
  let dailyTemplate = null;
  try {
    const dailyBars = await fetchHistoryFor(market, '1d', 300);
    dailyTemplate = trendTemplate(dailyBars);
  } catch {
    dailyTemplate = null;
  }
  const aksiyon = ui.scoreDirection.textContent;
  const context = {
    symbol: state.symbol,
    source: sourceNames[state.source],
    interval: state.interval,
    horizon: horizonLabel(state.horizon),
    method: state.method === 'ict' ? 'ICT' : 'Teknik indikatörler',
    lastPrice: state.currentBar?.close,
    currentCandle: state.currentBar,
    score: { direction: ui.scoreDirection.textContent, value: Number(ui.scoreNumber.textContent), factors: state.lastAnalysis.factors },
    indicators: {
      rsi14: ui.rsi.textContent,
      macd: ui.macd.textContent,
      ema9_21: ui.ema.textContent,
      vwap: ui.vwap.textContent,
      volumeRatio: ui.volumeRatio.textContent,
    },
    recentIntradayCandles: state.candles.slice(-12),
    action: aksiyon,
    higherTimeframe: state.higherTrend ? { interval: state.higherTrendInterval, direction: state.higherTrend } : null,
    financeSkills: {
      source: 'himself65/finance-skills · sepa-strategy + tradingview-mcp fikirleri',
      trendTemplate: dailyTemplate,
      rules: [
        'SEPA: yalnız Stage 2 (fiyat > 50/150/200 ortalamalar, ortalamalar yukarı sıralı, 200 yükseliyor) alım için uygundur.',
        'Giriş yalnız pivot (konsolidasyon tepesi) kırılımında; pivot +%5 üzerinde kovalamak yok.',
        'Kırılım hacmi 20 günlük ortalamanın en az 1,5 katı olmalı.',
        'Stop girişe en fazla %7-8 uzaklıkta, ödül/risk en az 2:1; değilse işlem yok.',
        'Risk yüzdeli pozisyon: adet = (hesap × risk%) / (giriş − stop).',
        'Piyasa ortamı zayıfsa (üst aralık aşağı, hacim yok) risk düşür veya işlem yok.',
      ],
      positionPlan: state.lastTradePlan || null,
    },
    note: `${market?.name || state.symbol}. Fiyat ve mumlar ${sourceNames[state.source]} canlı akışından gelir.`,
  };
  try {
    const result = await invoke('analyze_live_market', { model: ui.model.value, context });
    ui.aiResponse.textContent = result;
  } catch (error) {
    ui.aiResponse.textContent = String(error || 'AI isteği tamamlanamadı.');
  } finally {
    state.aiBusy = false;
    ui.runAi.classList.remove('loading');
    ui.runAi.disabled = !state.live || !state.aiReady;
  }
}

async function refreshAiStatus() {
  try {
    state.aiKeyStored = await invoke('ai_key_is_configured');
  } catch {
    state.aiKeyStored = false;
  }
  if (!state.aiKeyStored) {
    state.aiReady = false;
    state.aiModels = [];
    ui.settingsState.textContent = '';
    ui.settingsState.classList.remove('ready');
    ui.keyState.className = 'key-state';
    ui.keyState.lastElementChild.textContent = 'Yeni API anahtarını kaydedin';
    populateModels(FALLBACK_AI_MODELS);
  } else {
    await refreshAiModels(false);
  }
  ui.runAi.disabled = !state.live || !state.aiReady;
}

async function refreshAiModels(showResult) {
  try {
    const response = await invoke('list_ai_models');
    const models = response?.models || [];
    const defaultModel = response?.default_model;
    if (!models.length) throw new Error('Sağlayıcı kullanılabilir model listelemedi.');
    state.aiModels = models;
    state.aiReady = true;
    const note = document.querySelector('#ai-summary-note');
    if (note) note.textContent = 'SEPA trend şablonu · hazır';
    populateModels(models, defaultModel);
    populateSettingsModels(models, defaultModel);
    ui.settingsState.textContent = 'AI hazır';
    ui.settingsState.classList.add('ready');
    ui.keyState.className = 'key-state ready';
    ui.keyState.lastElementChild.textContent = `Bağlantı doğrulandı · ${models.length} model`;
    if (showResult) ui.aiResponse.textContent = `AI bağlantısı hazır. ${models.length} kullanılabilir model bulundu.`;
    return true;
  } catch (error) {
    state.aiReady = false;
    state.aiModels = [];
    populateModels(FALLBACK_AI_MODELS);
    populateSettingsModels(FALLBACK_AI_MODELS);
    ui.settingsState.textContent = 'AI hatası';
    ui.settingsState.classList.remove('ready');
    ui.keyState.className = 'key-state error';
    ui.keyState.lastElementChild.textContent = String(error || 'AI sağlayıcısı doğrulanamadı');
    if (showResult) ui.aiResponse.textContent = String(error || 'AI sağlayıcısı doğrulanamadı');
    return false;
  } finally {
    ui.runAi.disabled = !state.live || !state.aiReady;
  }
}

function populateSettingsModels(models = FALLBACK_AI_MODELS, defaultModel) {
  const select = document.querySelector('#ai-model-settings');
  if (!select) return;
  const previous = select.value;
  select.replaceChildren();
  for (const model of models) {
    const option = document.createElement('option');
    option.value = model;
    option.textContent = model;
    select.append(option);
  }
  const preferred = defaultModel || (models.includes('mistral-small-2603') ? 'mistral-small-2603' : models.includes('gpt-5.4-mini') ? 'gpt-5.4-mini' : models[0]);
  select.value = models.includes(previous) ? previous : preferred || '';
  const info = document.querySelector('#model-info');
  if (info) {
    info.textContent = `${models.length} model yüklendi. Varsayılan: ${preferred || '—'}`;
  }
}

function openSettings() {
  ui.settings.showModal();
  ui.apiKey.value = '';
  void refreshRemoteBacktest();
  void renderSignalAccuracy();
  renderMethod();
  renderAlerts();
  void refreshAiStatus();
  populateSettingsModels(state.aiModels.length ? state.aiModels : FALLBACK_AI_MODELS);
  document.querySelector('#default-method').value = state.method;
  document.querySelector('#default-horizon').value = state.horizon;
  document.querySelector('#show-volume').checked = true;
  document.querySelector('#show-ema-fast').checked = true;
  document.querySelector('#show-ema-slow').checked = true;
  const themeSelect = document.querySelector('#theme-select');
  if (themeSelect) themeSelect.value = state.theme;
  const candleColors = document.querySelector('#candle-colors');
  if (candleColors) candleColors.value = state.candleScheme || 'theme';
  const liveTimeout = document.querySelector('#live-timeout');
  if (liveTimeout) liveTimeout.value = String(state.liveTimeoutMs);
  const yahooRefresh = document.querySelector('#yahoo-refresh');
  if (yahooRefresh) yahooRefresh.value = String(state.yahooRefreshMs);
  const cryptoSource = document.querySelector('#default-crypto-source');
  if (cryptoSource) cryptoSource.value = state.preferredCryptoSource;
  const accountEmail = readSupabaseSession()?.email;
  const emailInput = document.querySelector('#supabase-email');
  if (emailInput) emailInput.value = accountEmail || '';
  renderSupabaseAccount();
}

async function saveAiKey() {
  const key = ui.apiKey.value.trim();
  if (!key) {
    ui.keyState.className = 'key-state error';
    ui.keyState.lastElementChild.textContent = 'Anahtar girilmedi';
    return;
  }
  const button = document.querySelector('#save-key');
  button.disabled = true;
  try {
    await invoke('save_ai_key', { apiKey: key });
    ui.apiKey.value = '';
    state.aiKeyStored = true;
    await refreshAiModels(true);
  } catch (error) {
    ui.keyState.className = 'key-state error';
    ui.keyState.lastElementChild.textContent = String(error || 'Anahtar kaydedilemedi');
  } finally {
    button.disabled = false;
  }
}

async function removeAiKey() {
  try {
    await invoke('remove_ai_key');
    state.aiReady = false;
    state.aiKeyStored = false;
    await refreshAiStatus();
  } catch (error) {
    ui.keyState.className = 'key-state error';
    ui.keyState.lastElementChild.textContent = String(error || 'Anahtar silinemedi');
  }
}

async function testAiConnection() {
  const button = ui.testAi;
  const selectedModel = ui.model.value || 'mistral-small-2603';
  button.disabled = true;
  ui.keyState.className = 'key-state';
  ui.keyState.lastElementChild.textContent = `AI uç noktası ve anahtar denetleniyor (${selectedModel})…`;
  try {
    state.aiKeyStored = await invoke('ai_key_is_configured');
    if (!state.aiKeyStored) throw new Error('Önce yeni API anahtarını kaydedin.');
    const result = await invoke('test_ai_connection', { model: selectedModel });
    ui.keyState.className = 'key-state ready';
    ui.keyState.lastElementChild.textContent = result;
    await refreshAiModels(false);
  } catch (error) {
    state.aiReady = false;
    ui.keyState.className = 'key-state error';
    ui.keyState.lastElementChild.textContent = String(error || 'AI bağlantısı doğrulanamadı');
  } finally {
    button.disabled = false;
    ui.runAi.disabled = !state.live || !state.aiReady;
  }
}

function showSearchError(message) {
  const element = document.querySelector('#search-error');
  if (!element) return;
  element.textContent = message || '';
  element.hidden = !message;
}

/* Four dark palettes plus light and the OS preference. The chart reads the same
   CSS variables, so switching a theme also recolours candles, EMAs and grid. */
const themePalettes = ['ocean', 'graphite', 'forest', 'copper'];
const themeStoreKey = 'piyasa:theme';

function normalizeTheme(value) {
  if (value === 'dark') return 'ocean';
  if (themePalettes.includes(value) || value === 'light' || value === 'system') return value;
  return 'ocean';
}

function applyTheme(mode) {
  const saved = normalizeTheme(mode);
  state.theme = saved;
  if (document.body) document.body.dataset.palette = saved;
  try {
    localStorage.setItem(themeStoreKey, saved);
  } catch {
    /* the preference is a convenience */
  }
  const resolved = saved === 'system'
    ? (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'ocean')
    : saved;
  document.documentElement.dataset.theme = resolved;
  const styles = getComputedStyle(document.documentElement);
  const read = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;
  chart.applyOptions({
    layout: {
      background: { type: ColorType.Solid, color: read('--bg', '#0d1117') },
      textColor: read('--text-3', '#7d8b98'),
    },
    grid: {
      vertLines: { color: read('--line', 'rgba(255,255,255,.05)') },
      horzLines: { color: read('--line', 'rgba(255,255,255,.05)') },
    },
  });
  emaFastSeries.applyOptions({ color: read('--ema-fast', '#58a6d6') });
  emaSlowSeries.applyOptions({ color: read('--ema-slow', '#9d8bd6') });
  if (state.candleScheme === 'theme') applyCandleColors('theme');
  const themeSelect = document.querySelector('#theme-select');
  if (themeSelect) themeSelect.value = saved;
}

const candlePalettes = {
  default: { up: '#3fae86', down: '#d96a63' },
  'blue-red': { up: '#4f8fd6', down: '#d96a63' },
  'green-red-traditional': { up: '#2f9e6e', down: '#cf5a52' },
};
const candleStoreKey = 'piyasa:candles';

/* "theme" takes the palette's own --up/--down, so switching the theme also
   recolours the candles. Other schemes pin their pair as inline variables. */
function applyCandleColors(scheme) {
  const root = document.documentElement;
  let up;
  let down;
  if (scheme === 'theme') {
    root.style.removeProperty('--up');
    root.style.removeProperty('--down');
    const styles = getComputedStyle(root);
    up = styles.getPropertyValue('--up').trim() || '#3fae86';
    down = styles.getPropertyValue('--down').trim() || '#d96a63';
  } else {
    const palette = candlePalettes[scheme] || candlePalettes.default;
    up = palette.up;
    down = palette.down;
    root.style.setProperty('--up', up);
    root.style.setProperty('--down', down);
  }
  state.candleScheme = scheme === 'theme' ? 'theme' : scheme;
  try {
    localStorage.setItem(candleStoreKey, state.candleScheme);
  } catch {
    /* the preference is a convenience */
  }
  candleSeries.applyOptions({
    upColor: up, downColor: down,
    wickUpColor: up, wickDownColor: down,
  });
  const select = document.querySelector('#candle-colors');
  if (select) select.value = state.candleScheme;
}

function registerEvents() {
  document.querySelectorAll('.market-tab').forEach((button) => {
    button.addEventListener('click', () => {
      state.group = button.dataset.group;
      document.querySelectorAll('.market-tab').forEach((tab) => {
        const active = tab === button;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', String(active));
      });
      renderMarketList();
    });
  });
  ui.search.addEventListener('input', () => {
    showSearchError('');
    renderMarketList();
  });
  document.querySelector('#open-backtest')?.addEventListener('click', () => {
    renderBacktestMemory();
    void refreshRemoteBacktest();
    const dialog = document.querySelector('#backtest-dialog');
    if (dialog && !dialog.open) dialog.showModal();
  });
  document.querySelector('#run-backtest')?.addEventListener('click', () => void runBacktest());
  document.querySelector('#scan-watchlist')?.addEventListener('click', () => void scanWatchlist());
  const feeInput = document.querySelector('#backtest-fee');
  if (feeInput) {
    feeInput.value = String(readFeePercent());
    feeInput.addEventListener('change', () => {
      const value = Math.max(0, Number(feeInput.value) || 0);
      localStorage.setItem(feeStoreKey, String(value));
      applyFee();
    });
  }
  document.querySelector('#reset-backtest')?.addEventListener('click', () => void resetBacktestRecord());
  document.querySelector('#copy-diagnostics')?.addEventListener('click', copyDiagnostics);
  document.querySelector('#clear-diagnostics')?.addEventListener('click', clearDiagnostics);
  document.querySelector('#add-alert')?.addEventListener('click', addPriceAlert);
  document.querySelector('#clear-alerts')?.addEventListener('click', clearAlerts);
  document.querySelector('#open-mini')?.addEventListener('click', openMiniWindow);
  document.querySelector('#clear-local-data')?.addEventListener('click', clearLocalData);
  document.querySelector('#export-backtest')?.addEventListener('click', exportBacktestCsv);
  document.querySelector('#export-signals')?.addEventListener('click', () => void exportSignalCsv());
  window.addEventListener('keydown', (event) => {
    if (event.key === 'F12' && invoke) void invoke('open_devtools').catch(() => {});
  });
  document.addEventListener('keydown', (event) => {
    const typing = ['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target?.tagName);
    const commandKey = (event.ctrlKey || event.metaKey) && event.key.toLocaleLowerCase('tr-TR') === 'k';
    if (typing || !(event.key === '/' || commandKey)) return;
    event.preventDefault();
    ui.search.focus();
    ui.search.select();
  });
  ui.search.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      const query = ui.search.value.trim().toUpperCase().replace(/\s+/g, '');
      showSearchError('');
      const aliases = {
        GOLD: 'XAUUSD', XAU: 'XAUUSD', XAUUSD: 'XAUUSD',
        SILVER: 'XAGUSDT', XAG: 'XAGUSDT', XAGUSD: 'XAGUSDT',
        BTCUSD: 'BTCUSDT', ETHUSD: 'ETHUSDT',
      };
      const normalizedQuery = marketAliases[query] || aliases[query] || query;
      const found = markets.find((market) => market.symbol === normalizedQuery || market.symbol.replace('.IS', '') === normalizedQuery || market.name.toUpperCase().includes(query));
      if (found) {
        selectMarket(found);
      } else {
        const customMarket = parseCustomSymbol(normalizedQuery);
        if (customMarket) {
          if (!markets.some((market) => market.symbol === customMarket.symbol)) markets.unshift(customMarket);
          state.group = 'all'; state.search.value = '';
          selectMarket(customMarket);
        } else {
          showSearchError(`${query} tanınmadı. Kripto için BTCUSDT, altın için XAUUSD, BIST için THYAO.IS, endeks için ^NDX dene.`);
        }
      }
    }
    if (event.key === 'Escape') ui.search.value = '';
  });

function parseCustomSymbol(query) {
  if (!query) return null;

  // Yahoo Finance format (stocks/indices starting with ^ or containing .)
  if (query.startsWith('^') || query.includes('.')) {
    return {
      symbol: query,
      name: 'Özel sembol (Yahoo)',
      icon: query.replace(/[\^\.].*/, '').slice(0, 4).toUpperCase(),
      group: query.endsWith('.IS') ? 'bist' : 'indices',
      sources: ['yahoo'],
      quote: query.endsWith('.IS') ? 'TRY' : 'USD',
      calendar: query.endsWith('.IS') ? 'bist' : 'us',
      custom: true,
    };
  }

  // Crypto/Bybit/Binance format with various quote currencies
  const quoteCurrencies = ['USDT', 'USDC', 'BUSD', 'FDUSD', 'TUSD', 'BTC', 'ETH', 'BNB', 'TRY', 'EUR', 'USD'];
  for (const quote of quoteCurrencies) {
    if (query.endsWith(quote) && query.length > quote.length + 1) {
      const base = query.slice(0, -quote.length);
      if (/^[A-Z0-9]{2,10}$/.test(base)) {
        const isBybitMetal = (base === 'XAU' || base === 'XAG') && quote === 'USDT';
        return {
          symbol: query,
          name: `${base}/${quote} ${isBybitMetal ? '(Bybit Lineer)' : ''}`,
          icon: base.slice(0, 2).toUpperCase(),
          group: isBybitMetal ? 'metals' : 'crypto',
          sources: isBybitMetal ? ['bybit'] : ['bybit', 'binance'],
          quote: quote,
          custom: true,
        };
      }
    }
  }

  // Bare base symbol - assume USDT
  if (/^[A-Z0-9]{2,10}$/.test(query)) {
    return {
      symbol: `${query}USDT`,
      name: `${query}/USDT (varsayılan)`,
      icon: query.slice(0, 2).toUpperCase(),
      group: 'crypto',
      sources: ['bybit', 'binance'],
      quote: 'USDT',
      custom: true,
    };
  }

  return null;
}
  document.querySelectorAll('[data-interval]').forEach((button) => button.addEventListener('click', () => {
    const next = button.dataset.interval;
    if (next === state.interval) return;
    state.interval = next;
    loadMarket();
  }));
  ui.source.addEventListener('change', () => {
    const market = selectedMarket();
    if (!market?.sources.includes(ui.source.value)) return;
    state.source = ui.source.value;
    loadMarket();
  });
  document.querySelector('#refresh-market').addEventListener('click', loadMarket);
  document.querySelector('#fit-chart').addEventListener('click', () => chart.timeScale().fitContent());
  document.querySelector('#ema-fast-toggle').addEventListener('change', (event) => emaFastSeries.applyOptions({ visible: event.target.checked }));
  document.querySelector('#ema-slow-toggle').addEventListener('change', (event) => emaSlowSeries.applyOptions({ visible: event.target.checked }));
  document.querySelectorAll('[data-method]').forEach((button) => button.addEventListener('click', () => {
    state.method = button.dataset.method;
    document.querySelectorAll('[data-method]').forEach((tab) => {
      const active = tab === button;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    if (state.live) updateScore(computeIndicators(state.candles));
  }));
  ui.horizon.addEventListener('change', () => {
    state.horizon = ui.horizon.value;
    if (state.live) updateScore(computeIndicators(state.candles));
  });
  ui.model.addEventListener('change', () => {
    ui.aiResponse.textContent = `Seçili model: ${ui.model.value}. Canlı akış bağlıyken yorumlatabilirsin.`;
  });
  ui.runAi.addEventListener('click', runAiAnalysis);
  ui.updateButton.addEventListener('click', () => void checkForUpdates(false));
  ui.installUpdate.addEventListener('click', () => void installPendingUpdate());
  document.querySelector('#close-update-dialog').addEventListener('click', closeUpdateDialog);
  document.querySelector('#later-update').addEventListener('click', closeUpdateDialog);
  document.querySelector('#open-settings').addEventListener('click', openSettings);
  document.querySelector('#open-settings-inline').addEventListener('click', openSettings);
  document.querySelector('#save-key').addEventListener('click', saveAiKey);
  document.querySelector('#remove-key').addEventListener('click', removeAiKey);
  ui.testAi.addEventListener('click', testAiConnection);
  document.querySelector('#toggle-key').addEventListener('click', () => {
    ui.apiKey.type = ui.apiKey.type === 'password' ? 'text' : 'password';
  });

  // Settings dialog tab switching
  document.querySelectorAll('.dialog-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      document.querySelectorAll('.dialog-tab').forEach((t) => {
        t.classList.toggle('active', t === tab);
        t.setAttribute('aria-selected', t === tab);
      });
      document.querySelectorAll('.tab-panel').forEach((panel) => {
        panel.classList.toggle('active', panel.id === `tab-${target}`);
      });
    });
  });

  // Settings: AI model selection sync
  const aiModelSettings = document.querySelector('#ai-model-settings');
  if (aiModelSettings) {
    aiModelSettings.addEventListener('change', () => {
      ui.model.value = aiModelSettings.value;
      ui.aiResponse.textContent = `Seçili model: ${aiModelSettings.value}. Canlı akış bağlıyken yorumlatabilirsin.`;
    });
  }

  // Settings: Default method
  const defaultMethod = document.querySelector('#default-method');
  if (defaultMethod) {
    defaultMethod.addEventListener('change', () => {
      state.method = defaultMethod.value;
      document.querySelectorAll('[data-method]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.method === state.method);
        btn.setAttribute('aria-selected', btn.dataset.method === state.method);
      });
      if (state.live) updateScore(computeIndicators(state.candles));
    });
  }

  // Settings: Default horizon
  const defaultHorizon = document.querySelector('#default-horizon');
  if (defaultHorizon) {
    defaultHorizon.addEventListener('change', () => {
      state.horizon = defaultHorizon.value;
      ui.horizon.value = state.horizon;
      if (state.live) updateScore(computeIndicators(state.candles));
    });
  }

  // Settings: Chart toggles
  const showVolume = document.querySelector('#show-volume');
  if (showVolume) showVolume.addEventListener('change', (e) => volumeSeries.applyOptions({ visible: e.target.checked }));
  const showEmaFast = document.querySelector('#show-ema-fast');
  if (showEmaFast) showEmaFast.addEventListener('change', (e) => emaFastSeries.applyOptions({ visible: e.target.checked }));
  const showEmaSlow = document.querySelector('#show-ema-slow');
  if (showEmaSlow) showEmaSlow.addEventListener('change', (e) => emaSlowSeries.applyOptions({ visible: e.target.checked }));
  const showGrid = document.querySelector('#show-grid');
  if (showGrid) showGrid.addEventListener('change', (e) => chart.applyOptions({
    grid: { vertLines: { visible: e.target.checked }, horzLines: { visible: e.target.checked } },
  }));

  // Settings: appearance and data cadence
  const themeSelect = document.querySelector('#theme-select');
  if (themeSelect) themeSelect.addEventListener('change', () => applyTheme(themeSelect.value));
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
    if (state.theme === 'system') applyTheme('system');
  });
  const candleColors = document.querySelector('#candle-colors');
  if (candleColors) candleColors.addEventListener('change', () => applyCandleColors(candleColors.value));
  const liveTimeout = document.querySelector('#live-timeout');
  if (liveTimeout) liveTimeout.addEventListener('change', () => {
    state.liveTimeoutMs = Number(liveTimeout.value) || LIVE_TIMEOUT_MS;
  });
  const yahooRefresh = document.querySelector('#yahoo-refresh');
  if (yahooRefresh) yahooRefresh.addEventListener('change', () => {
    state.yahooRefreshMs = Number(yahooRefresh.value) || 60_000;
  });
  const cryptoSource = document.querySelector('#default-crypto-source');
  if (cryptoSource) cryptoSource.addEventListener('change', () => {
    state.preferredCryptoSource = cryptoSource.value;
    const market = selectedMarket();
    if (market?.group === 'crypto') {
      state.source = cryptoSource.value;
      void loadMarket();
    }
  });

  // Settings: Supabase backtest store and shared account
  const syncSupabase = document.querySelector('#sync-supabase');
  if (syncSupabase) syncSupabase.addEventListener('click', () => void refreshRemoteBacktest(true));
  const sendOtp = document.querySelector('#send-otp');
  if (sendOtp) sendOtp.addEventListener('click', () => void sendOtpCode());
  const signOut = document.querySelector('#signout-supabase');
  if (signOut) signOut.addEventListener('click', () => void signOutSupabase());

  // Settings: Add custom symbol
  const addCustomSymbol = document.querySelector('#add-custom-symbol');
  if (addCustomSymbol) {
    addCustomSymbol.addEventListener('click', () => {
      const symbol = document.querySelector('#custom-symbol')?.value?.trim()?.toUpperCase();
      const name = document.querySelector('#custom-name')?.value?.trim() || 'Özel sembol';
      const group = document.querySelector('#custom-group')?.value || 'crypto';
      if (!symbol) return;
      const formattedSymbol = symbol.endsWith('USDT') ? symbol : `${symbol}USDT`;
      if (markets.some((m) => m.symbol === formattedSymbol)) {
        alert('Bu sembol zaten listede var.');
        return;
      }
      const icon = formattedSymbol.slice(0, 2).toUpperCase();
      const custom = { symbol: formattedSymbol, name, icon, group, sources: group === 'crypto' ? ['bybit', 'binance'] : ['bybit'], quote: 'USDT' };
      markets.unshift(custom);
      renderMarketList();
      selectMarket(custom);
      document.querySelector('#custom-symbol').value = '';
      document.querySelector('#custom-name').value = '';
    });
  }

  chart.subscribeCrosshairMove(handleCrosshair);
}

function populateModels(models = FALLBACK_AI_MODELS, defaultModel) {
  const previous = ui.model.value;
  ui.model.replaceChildren();
  for (const model of models) {
    const option = document.createElement('option');
    option.value = model;
    option.textContent = model;
    ui.model.append(option);
  }
  const preferred = defaultModel || (models.includes('mistral-small-2603') ? 'mistral-small-2603' : models.includes('gpt-5.4-mini') ? 'gpt-5.4-mini' : models[0]);
  ui.model.value = models.includes(previous) ? previous : preferred || '';
}

/* The shell owns the version; the label is empty until the shell answers, so a
   browser preview (no Tauri) simply shows the description. */
async function renderAppVersion() {
  const label = document.querySelector('#app-version');
  if (!label) return;
  let version = '';
  try {
    version = (await window.__TAURI__?.app?.getVersion?.()) || '';
  } catch {
    version = '';
  }
  label.textContent = versionLabel(version);
}

async function init() {
  installDiagnostics();
  void renderAppVersion();
  // The mini window loads the same app with a flag and hides everything but
  // the price and the score.
  if (new URLSearchParams(window.location.search).get('mini') === '1') {
    document.documentElement.classList.add('mini-mode');
  }
  applyTheme(localStorage.getItem(themeStoreKey) || state.theme);
  applyFee();
  void backfillOpenSignals();
  applyCandleColors(localStorage.getItem(candleStoreKey) || state.candleScheme);
  populateModels(FALLBACK_AI_MODELS);
  registerEvents();
  watchRemoteRefresh();
  window.addEventListener('hashchange', () => void adoptAddressSession());
  void adoptAddressSession();
  watchAuthLink();
  renderMarketList();
  void refreshRemoteBacktest(true);
  updateClock();
  window.setInterval(updateClock, 1000);
  void refreshAiStatus();
  await loadMarket();
  window.setTimeout(() => void checkForUpdates(true), 5000);
}

void init();
