use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{Emitter, Manager};

#[derive(Debug, Deserialize)]
struct YahooChartResponse {
    chart: YahooChart,
}

#[derive(Debug, Deserialize)]
struct YahooChart {
    #[serde(default)]
    result: Vec<YahooResult>,
    error: Option<YahooError>,
}

#[derive(Debug, Deserialize)]
struct YahooError {
    description: Option<String>,
}

#[derive(Debug, Deserialize)]
struct YahooResult {
    #[serde(default)]
    timestamp: Vec<i64>,
    #[serde(default)]
    indicators: YahooIndicators,
    #[serde(default)]
    meta: YahooMeta,
}

#[derive(Debug, Default, Deserialize)]
struct YahooIndicators {
    #[serde(default)]
    quote: Vec<YahooQuote>,
}

#[derive(Debug, Default, Deserialize)]
struct YahooQuote {
    #[serde(default)]
    open: Vec<Option<f64>>,
    #[serde(default)]
    high: Vec<Option<f64>>,
    #[serde(default)]
    low: Vec<Option<f64>>,
    #[serde(default)]
    close: Vec<Option<f64>>,
    #[serde(default)]
    volume: Vec<Option<f64>>,
}

#[derive(Debug, Default, Deserialize)]
struct YahooMeta {
    currency: Option<String>,
    #[serde(rename = "exchangeTimezoneName")]
    exchange_timezone: Option<String>,
    #[serde(rename = "marketState")]
    market_state: Option<String>,
    #[serde(rename = "currentTradingPeriod")]
    current_trading_period: Option<YahooTradingPeriods>,
    #[serde(rename = "shortName")]
    short_name: Option<String>,
    symbol: Option<String>,
}

#[derive(Debug, Default, Deserialize)]
struct YahooTradingPeriods {
    regular: Option<YahooTradingPeriod>,
}

#[derive(Debug, Default, Deserialize)]
struct YahooTradingPeriod {
    start: Option<i64>,
    end: Option<i64>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct Candle {
    time: i64,
    open: f64,
    high: f64,
    low: f64,
    close: f64,
    volume: f64,
    sma20: Option<f64>,
    sma50: Option<f64>,
    ema12: Option<f64>,
    ema26: Option<f64>,
    rsi14: Option<f64>,
    macd: Option<f64>,
    macd_signal: Option<f64>,
    macd_histogram: Option<f64>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct Signal {
    action: &'static str,
    score: i32,
    reasons: Vec<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct SignalEvent {
    time: i64,
    action: &'static str,
    score: i32,
    price: f64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct IndicatorSummary {
    rsi14: Option<f64>,
    macd: Option<f64>,
    macd_signal: Option<f64>,
    macd_histogram: Option<f64>,
    sma20: Option<f64>,
    sma50: Option<f64>,
    ema12: Option<f64>,
    ema26: Option<f64>,
    volume_ratio: Option<f64>,
    change: f64,
    change_percent: f64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct MarketSnapshot {
    symbol: String,
    name: String,
    currency: String,
    exchange_timezone: Option<String>,
    fetched_at: u64,
    source: &'static str,
    candles: Vec<Candle>,
    signal: Signal,
    signal_history: Vec<SignalEvent>,
    indicators: IndicatorSummary,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct RealtimeCandle {
    time: i64,
    open: f64,
    high: f64,
    low: f64,
    close: f64,
    volume: f64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct SpotQuote {
    symbol: String,
    description: String,
    currency: String,
    price: f64,
    open: Option<f64>,
    high: Option<f64>,
    low: Option<f64>,
    change: Option<f64>,
    change_percent: Option<f64>,
    price_scale: Option<f64>,
    update_mode: Option<String>,
    fetched_at: u64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct YahooIntradaySnapshot {
    symbol: String,
    name: String,
    currency: String,
    exchange_timezone: Option<String>,
    market_state: Option<String>,
    market_open: Option<bool>,
    fetched_at: u64,
    candles: Vec<RealtimeCandle>,
}

const AI_SERVICE: &str = "com.piyasapusula.desktop";
const AI_USERNAME: &str = "analysis-provider";
const AI_API_BASE: &str = "https://gpt.crax.lol/v1";

fn credential_entry() -> Result<keyring::Entry, String> {
    keyring::Entry::new(AI_SERVICE, AI_USERNAME)
        .map_err(|_| "Windows Kimlik Bilgisi Yöneticisi açılamadı.".to_string())
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct AiModelsResponse {
    models: Vec<String>,
    default_model: Option<String>,
}

#[tauri::command]
fn save_ai_key(api_key: String) -> Result<(), String> {
    let api_key = api_key.trim();
    if !(16..=512).contains(&api_key.len()) {
        return Err("API anahtarı uzunluğu geçersiz.".to_string());
    }
    credential_entry()?
        .set_password(api_key)
        .map_err(|_| "API anahtarı Windows Kimlik Bilgisi Yöneticisi'ne kaydedilemedi.".to_string())
}

#[tauri::command]
fn remove_ai_key() -> Result<(), String> {
    let entry = credential_entry()?;
    match entry.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(_) => Err("API anahtarı Windows Kimlik Bilgisi Yöneticisi'nden silinemedi.".to_string()),
    }
}

#[tauri::command]
fn ai_key_is_configured() -> Result<bool, String> {
    match credential_entry()?.get_password() {
        Ok(value) => Ok(!value.trim().is_empty()),
        Err(keyring::Error::NoEntry) => Ok(false),
        Err(_) => Err("Windows Kimlik Bilgisi Yöneticisi okunamadı.".to_string()),
    }
}

async fn fetch_kline_batch(
    source: &str,
    symbol: &str,
    interval: &str,
    limit: u32,
    end_ms: Option<i64>,
) -> Result<Vec<RealtimeCandle>, String> {
    let source = source.to_lowercase();
    let symbol = symbol.trim().to_uppercase();
    if !matches!(source.as_str(), "binance" | "bybit") {
        return Err("Canlı veri kaynağı Binance veya Bybit olmalı.".to_string());
    }
    if symbol.is_empty()
        || symbol.len() > 24
        || !symbol.chars().all(|ch| ch.is_ascii_uppercase() || ch.is_ascii_digit())
    {
        return Err("Borsa sembolü geçersiz.".to_string());
    }

    let interval = match (source.as_str(), interval) {
        ("binance", "1m" | "3m" | "5m" | "15m" | "30m" | "1h" | "4h") => interval,
        ("bybit", "1m") => "1",
        ("bybit", "3m") => "3",
        ("bybit", "5m") => "5",
        ("bybit", "15m") => "15",
        ("bybit", "30m") => "30",
        ("bybit", "1h") => "60",
        ("bybit", "4h") => "240",
        ("bybit", "1d") => "D",
        _ => return Err("Bu kaynakta seçili mum aralığı desteklenmiyor.".to_string()),
    };

    let url = if source == "binance" {
        let window = end_ms.map(|end| format!("&endTime={end}")).unwrap_or_default();
        format!("https://api.binance.com/api/v3/klines?symbol={symbol}&interval={interval}&limit={limit}{window}")
    } else {
        let window = end_ms.map(|end| format!("&end={end}")).unwrap_or_default();
        format!("https://api.bybit.com/v5/market/kline?category=linear&symbol={symbol}&interval={interval}&limit={limit}{window}")
    };
    let response = reqwest::Client::builder()
        .user_agent("PiyasaPusula/0.2")
        .timeout(std::time::Duration::from_secs(12))
        .build()
        .map_err(|_| "Piyasa bağlantısı başlatılamadı.".to_string())?
        .get(url)
        .send()
        .await
        .map_err(|_| "Piyasa verisine ulaşılamadı.".to_string())?
        .error_for_status()
        .map_err(|error| format!("Canlı veri sağlayıcı isteği reddetti: {error}"))?;
    let body = response
        .json::<Value>()
        .await
        .map_err(|_| "Piyasa mumları okunamadı.".to_string())?;

    let rows = if source == "binance" {
        body.as_array()
    } else {
        if body.get("retCode").and_then(Value::as_i64).unwrap_or(-1) != 0 {
            let reason = body
                .get("retMsg")
                .and_then(Value::as_str)
                .unwrap_or("Bybit bu sembolü sunmuyor.");
            return Err(reason.to_string());
        }
        body.get("result")
            .and_then(|result| result.get("list"))
            .and_then(Value::as_array)
    }
    .ok_or_else(|| "Piyasa kaynağından mum listesi gelmedi.".to_string())?;

    let mut rows = rows.clone();
    if source == "bybit" {
        rows.reverse();
    }

    let mut candles = Vec::with_capacity(rows.len());
    for row in &rows {
        let Some(fields) = row.as_array() else { continue };
        let (Some(time), Some(open), Some(high), Some(low), Some(close), Some(volume)) = (
            fields.first().and_then(value_i64),
            fields.get(1).and_then(value_f64),
            fields.get(2).and_then(value_f64),
            fields.get(3).and_then(value_f64),
            fields.get(4).and_then(value_f64),
            fields.get(5).and_then(value_f64),
        ) else {
            continue;
        };
        candles.push(RealtimeCandle {
            time: if time > 10_000_000_000 { time / 1000 } else { time },
            open,
            high,
            low,
            close,
            volume,
        });
    }

    if candles.is_empty() {
        return Err(format!("{symbol} için gün içi mum verisi bulunamadı."));
    }
    Ok(candles)
}

#[tauri::command]
async fn fetch_intraday_candles(
    source: String,
    symbol: String,
    interval: String,
) -> Result<Vec<RealtimeCandle>, String> {
    fetch_kline_batch(&source, &symbol, &interval, 180, None).await
}

/// Longer history for the backtest. One request returns at most 1000 bars, so
/// walk backwards with the provider's end cursor until the requested depth is
/// reached (or the venue runs out of history).
#[tauri::command]
async fn fetch_history(
    source: String,
    symbol: String,
    interval: String,
    limit: u32,
) -> Result<Vec<RealtimeCandle>, String> {
    let want = limit.clamp(120, 6000) as usize;
    let mut collected: Vec<RealtimeCandle> = Vec::new();
    let mut end: Option<i64> = None;
    let mut oldest_seen = i64::MAX;
    for _ in 0..6 {
        if collected.len() >= want {
            break;
        }
        let page = fetch_kline_batch(&source, &symbol, &interval, 1000, end).await?;
        let Some(oldest) = page.first().map(|candle| candle.time) else {
            break;
        };
        if oldest >= oldest_seen {
            break;
        }
        oldest_seen = oldest;
        collected.extend(page);
        collected.sort_by_key(|candle| candle.time);
        collected.dedup_by_key(|candle| candle.time);
        end = Some(oldest * 1000 - 1);
    }
    if collected.is_empty() {
        return Err("Geçmiş mum verisi boş döndü.".to_string());
    }
    let drop = collected.len().saturating_sub(want);
    collected.drain(..drop);
    Ok(collected)
}

/// Reads the same quote the TradingView symbol page shows. TradingView's public
/// scanner endpoint needs no key and returns the last traded price of the
/// requested symbol, so spot XAU/USD matches the site instead of a derivatives
/// venue quote.
#[tauri::command]
async fn fetch_spot_quote(symbol: String) -> Result<SpotQuote, String> {
    let symbol = symbol.trim().to_uppercase();
    if symbol.is_empty()
        || symbol.len() > 24
        || symbol.matches(':').count() != 1
        || !symbol
            .chars()
            .all(|ch| ch.is_ascii_alphanumeric() || ch == ':')
    {
        return Err("TradingView sembolü geçersiz. Örnek: FX_IDC:XAUUSD".to_string());
    }

    let encoded = symbol.replace(':', "%3A");
    let url = format!(
        "https://scanner.tradingview.com/symbol?symbol={encoded}&fields=close,close%7C1,change,change_abs,open,high,low,pricescale,update_mode,description,currency"
    );
    let response = reqwest::Client::builder()
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 PiyasaPusula/0.3")
        .timeout(std::time::Duration::from_secs(12))
        .build()
        .map_err(|_| "TradingView bağlantısı başlatılamadı.".to_string())?
        .get(url)
        .header("Referer", "https://www.tradingview.com/")
        .send()
        .await
        .map_err(|_| "TradingView kotasyonuna ulaşılamadı.".to_string())?
        .error_for_status()
        .map_err(|error| format!("TradingView isteği reddetti: {error}"))?
        .json::<Value>()
        .await
        .map_err(|_| "TradingView yanıtı okunamadı.".to_string())?;

    if response.get("code").and_then(Value::as_str) == Some("symbol_not_exists") {
        return Err(format!("TradingView bu sembolü tanımıyor: {symbol}"));
    }

    // `close` is the price the symbol page prints; `close|1` is the running one
    // minute bar and only used as a fallback.
    let price = response
        .get("close")
        .and_then(value_f64)
        .or_else(|| response.get("close|1").and_then(value_f64))
        .ok_or_else(|| format!("TradingView {symbol} için fiyat döndürmedi."))?;
    let open = response.get("open").and_then(value_f64);
    // TradingView measures the change from the previous session close, which is
    // not always the session open, so its own fields win over a computed delta.
    let change = response
        .get("change_abs")
        .and_then(value_f64)
        .or_else(|| open.map(|open| price - open));
    let change_percent = response
        .get("change")
        .and_then(value_f64)
        .or_else(|| match (change, open) {
            (Some(change), Some(open)) if open.abs() > f64::EPSILON => Some(change / open * 100.0),
            _ => None,
        });
    let fetched_at = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();

    Ok(SpotQuote {
        description: response
            .get("description")
            .and_then(Value::as_str)
            .unwrap_or(&symbol)
            .to_string(),
        currency: response
            .get("currency")
            .and_then(Value::as_str)
            .unwrap_or("USD")
            .to_string(),
        price,
        open,
        high: response.get("high").and_then(value_f64),
        low: response.get("low").and_then(value_f64),
        change,
        change_percent,
        price_scale: response.get("pricescale").and_then(value_f64),
        update_mode: response
            .get("update_mode")
            .and_then(Value::as_str)
            .map(str::to_string),
        fetched_at,
        symbol,
    })
}

#[tauri::command]
async fn fetch_yahoo_intraday(symbol: String, interval: String) -> Result<YahooIntradaySnapshot, String> {
    let symbol = symbol.trim().to_uppercase();
    if symbol.is_empty()
        || symbol.len() > 32
        || !symbol
            .chars()
            .all(|ch| ch.is_ascii_alphanumeric() || matches!(ch, '.' | '-' | '^' | '='))
    {
        return Err("Yahoo Finance sembolü geçersiz.".to_string());
    }

    let (provider_interval, range) = match interval.as_str() {
        "1m" => ("1m", "1d"),
        "5m" => ("5m", "5d"),
        "15m" => ("15m", "5d"),
        "30m" => ("30m", "5d"),
        "1h" => ("60m", "5d"),
        "1d" => ("1d", "3mo"),
        _ => return Err("Yahoo Finance bu mum aralığını desteklemiyor.".to_string()),
    };

    let url = format!(
        "https://query2.finance.yahoo.com/v8/finance/chart/{symbol}?range={range}&interval={provider_interval}"
    );
    let response = reqwest::Client::builder()
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 PiyasaPusula/0.2")
        .timeout(std::time::Duration::from_secs(15))
        .build()
        .map_err(|_| "Yahoo Finance bağlantısı başlatılamadı.".to_string())?
        .get(url)
        .send()
        .await
        .map_err(|_| "Yahoo Finance verisine ulaşılamadı.".to_string())?
        .error_for_status()
        .map_err(|error| format!("Yahoo Finance isteği reddetti: {error}"))?;
    let response = response
        .json::<YahooChartResponse>()
        .await
        .map_err(|_| "Yahoo Finance yanıtı okunamadı.".to_string())?;

    if let Some(error) = response.chart.error {
        return Err(error
            .description
            .unwrap_or_else(|| format!("{symbol} için piyasa verisi bulunamadı.")));
    }
    let result = response
        .chart
        .result
        .into_iter()
        .next()
        .ok_or_else(|| format!("{symbol} için piyasa verisi bulunamadı."))?;
    let quote = result
        .indicators
        .quote
        .into_iter()
        .next()
        .ok_or_else(|| format!("{symbol} için mum verisi bulunamadı."))?;

    let mut candles = Vec::new();
    for (index, time) in result.timestamp.iter().copied().enumerate() {
        let Some(close) = quote.close.get(index).copied().flatten() else {
            continue;
        };
        let open = quote.open.get(index).copied().flatten().unwrap_or(close);
        let high = quote.high.get(index).copied().flatten().unwrap_or(close.max(open));
        let low = quote.low.get(index).copied().flatten().unwrap_or(close.min(open));
        let volume = quote.volume.get(index).copied().flatten().unwrap_or(0.0);
        candles.push(RealtimeCandle {
            time,
            open,
            high,
            low,
            close,
            volume,
        });
    }
    if candles.is_empty() {
        return Err(format!("{symbol} için seçili aralıkta mum bulunamadı."));
    }

    let regular = result
        .meta
        .current_trading_period
        .as_ref()
        .and_then(|periods| periods.regular.as_ref());
    let start = regular.and_then(|period| period.start);
    let end = regular.and_then(|period| period.end);
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs() as i64;
    let market_open = match (start, end) {
        (Some(start), Some(end)) if start > 0 && end > start => Some(now >= start && now < end),
        _ => result.meta.market_state.as_deref().map(|state| state == "REGULAR"),
    };
    let fetched_at = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    let name = result
        .meta
        .short_name
        .unwrap_or_else(|| symbol.trim_start_matches('^').to_string());
    let currency = result.meta.currency.unwrap_or_else(|| "—".to_string());

    Ok(YahooIntradaySnapshot {
        symbol: result.meta.symbol.unwrap_or(symbol),
        name,
        currency,
        exchange_timezone: result.meta.exchange_timezone,
        market_state: result.meta.market_state,
        market_open,
        fetched_at,
        candles,
    })
}

fn value_f64(value: &Value) -> Option<f64> {
    value.as_f64().or_else(|| value.as_str().and_then(|text| text.parse().ok()))
}

fn value_i64(value: &Value) -> Option<i64> {
    value.as_i64().or_else(|| value.as_str().and_then(|text| text.parse().ok()))
}

#[tauri::command]
async fn list_ai_models() -> Result<AiModelsResponse, String> {
    let api_key = credential_entry()?
        .get_password()
        .map_err(|_| "AI sağlayıcı anahtarı kayıtlı değil. Ayarlar'dan yeni anahtarı kaydedin.".to_string())?;
    let response = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(20))
        .build()
        .map_err(|_| "AI bağlantısı başlatılamadı.".to_string())?
        .get(format!("{AI_API_BASE}/models"))
        .bearer_auth(api_key)
        .send()
        .await
        .map_err(|error| format!("AI sağlayıcısına ulaşılamadı: {error}"))?;
    let status = response.status();
    let body = response
        .text()
        .await
        .map_err(|_| "AI sağlayıcısının model yanıtı okunamadı.".to_string())?;
    if !status.is_success() {
        return Err(ai_http_error(status.as_u16(), &body));
    }

    let body = serde_json::from_str::<Value>(&body)
        .map_err(|_| format!("AI sağlayıcısı geçerli JSON model listesi döndürmedi. Yanıt: {}", body.chars().take(500).collect::<String>()))?;
    let candidates = body
        .get("data")
        .and_then(Value::as_array)
        .or_else(|| body.get("models").and_then(Value::as_array));
    let mut models = candidates
        .into_iter()
        .flatten()
        .filter_map(|item| {
            item.get("id")
                .or_else(|| item.get("name"))
                .and_then(Value::as_str)
                .map(str::trim)
                .filter(|id| !id.is_empty() && id.len() <= 128)
                .map(str::to_string)
        })
        .collect::<Vec<_>>();
    models.sort();
    models.dedup();
    if models.is_empty() {
        return Err("AI sağlayıcısı kullanılabilir model listesi döndürmedi.".to_string());
    }

    // Preferred default models in order
    let preferred = ["mistral-small-2603", "gpt-5.4-mini", "gpt-oss-120b", "claude-haiku-5-5"];
    let default_model = preferred.iter().find(|m| models.contains(&m.to_string())).cloned().map(String::from).or_else(|| models.first().cloned());

    Ok(AiModelsResponse { models, default_model })
}

fn ai_http_error(status: u16, body: &str) -> String {
    let value = serde_json::from_str::<Value>(body).ok();
    let detail = value
        .as_ref()
        .and_then(|value| value.get("error"))
        .and_then(|error| error.get("message").or_else(|| error.get("detail")))
        .and_then(Value::as_str)
        .or_else(|| value.as_ref().and_then(|value| value.get("message")).and_then(Value::as_str))
        .map(str::trim)
        .filter(|text| !text.is_empty())
        .unwrap_or("");
    match status {
        401 => "AI sağlayıcısı API anahtarını kabul etmedi (401). Anahtarı yenileyip Ayarlar'da tekrar kaydedin.".to_string(),
        403 => "AI sağlayıcısı bu anahtara erişim izni vermedi (403). Hesap ve model yetkilerini kontrol edin.".to_string(),
        404 => format!("AI uç noktası veya seçili model bulunamadı (404). {detail}"),
        429 => "AI sağlayıcısı istek sınırına ulaştı (429). Biraz bekleyip tekrar deneyin.".to_string(),
        _ if detail.is_empty() => format!("AI isteği başarısız oldu ({status})."),
        _ => format!("AI isteği başarısız oldu ({status}): {detail}"),
    }
}

#[tauri::command]
async fn analyze_live_market(model: String, context: Value) -> Result<String, String> {
    if model.trim().is_empty()
        || model.len() > 128
        || !model
            .chars()
            .all(|ch| ch.is_ascii_alphanumeric() || matches!(ch, '-' | '_' | '.' | '/' | ':'))
    {
        return Err("Seçili AI model kimliği geçersiz.".to_string());
    }
    let context_text = serde_json::to_string(&context)
        .map_err(|_| "Canlı analiz bağlamı hazırlanamadı.".to_string())?;
    if context_text.len() > 20_000 {
        return Err("Canlı analiz verisi çok büyük.".to_string());
    }

    let api_key = credential_entry()?
        .get_password()
        .map_err(|_| "AI API anahtarını Ayarlar bölümünde kaydedin.".to_string())?;
    let response = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(45))
        .build()
        .map_err(|_| "AI bağlantısı başlatılamadı.".to_string())?
        .post(format!("{AI_API_BASE}/chat/completions"))
        .bearer_auth(api_key)
        .json(&json!({
            "model": model,
            "temperature": 0.2,
            "stream": false,
            "messages": [
                {
                    "role": "system",
                    "content": "Canlı piyasa ekranı için kısa Türkçe analiz sun. Bağlamdaki financeSkills alanı himself65/finance-skills deposundaki SEPA ve çoklu zaman dilimi kurallarından uyarlanmıştır; sunulan kontrol listesini ve kuralları uygula. Yalnızca verilen anlık fiyat, mumlar, göstergeler, günlük trend şablonu ve işlem planını kullan; veride olmayan seviye, haber, temel veri ya da göreli güç uydurma, ölçülmeyen maddeyi \"ölçülmüyor\" diye işaretle. Yanıtı şu sırayla ve kısa tut: 1) Durum: Stage 2 mi değil mi ve gerekçesi. 2) Trend şablonu: sekiz maddeyi geçti/kaldı diye say, değerlerini yaz. 3) Giriş: pivot veya +%5 bölgesi ve 1,5 kat hacim şartı sağlanıyor mu. 4) Risk: stop mesafesi, 2:1 ödül/risk kontrolü ve önerilen risk yüzdesi. 5) Karar: uygun, izle veya vazgeç; her durumda belirsizliği belirt. Kesin getiri vaadi ya da yatırım tavsiyesi verme."
                },
                { "role": "user", "content": context_text }
            ]
        }))
        .send()
        .await
        .map_err(|error| format!("AI sağlayıcısına ulaşılamadı: {error}"))?;

    let status = response.status();
    let body = response
        .text()
        .await
        .map_err(|_| "AI yanıtı okunamadı.".to_string())?;
    if !status.is_success() {
        return Err(ai_http_error(status.as_u16(), &body));
    }
    let body = serde_json::from_str::<Value>(&body)
        .map_err(|_| format!("AI sağlayıcısı geçerli JSON yanıtı döndürmedi. Yanıt: {}", body.chars().take(500).collect::<String>()))?;

    let content = body
        .get("choices")
        .and_then(Value::as_array)
        .and_then(|choices| choices.first())
        .and_then(|choice| choice.get("message"))
        .and_then(|message| message.get("content"))
        .ok_or_else(|| "AI yanıtında analiz metni bulunamadı.".to_string())?;
    if let Some(text) = content.as_str() {
        return Ok(text.to_string());
    }
    if let Some(parts) = content.as_array() {
        let text = parts
            .iter()
            .filter_map(|part| part.get("text").and_then(Value::as_str))
            .collect::<Vec<_>>()
            .join("\n");
        if !text.is_empty() {
            return Ok(text);
        }
    }
    Err("AI yanıtında analiz metni bulunamadı.".to_string())
}

#[tauri::command]
async fn test_ai_connection(model: Option<String>) -> Result<String, String> {
    let api_key = credential_entry()?
        .get_password()
        .map_err(|_| "AI API anahtarını Ayarlar bölümünde kaydedin.".to_string())?;

    let test_model = model.unwrap_or_else(|| "mistral-small-2603".to_string());
    let response = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(30))
        .build()
        .map_err(|_| "AI bağlantısı başlatılamadı.".to_string())?
        .post(format!("{AI_API_BASE}/chat/completions"))
        .bearer_auth(api_key)
        .json(&json!({
            "model": test_model,
            "temperature": 0.1,
            "max_tokens": 50,
            "stream": false,
            "messages": [
                { "role": "user", "content": "Merhaba, bağlantı testi." }
            ]
        }))
        .send()
        .await
        .map_err(|error| format!("AI sağlayıcısına ulaşılamadı: {error}"))?;

    let status = response.status();
    let body = response
        .text()
        .await
        .map_err(|_| "AI yanıtı okunamadı.".to_string())?;
    if !status.is_success() {
        return Err(ai_http_error(status.as_u16(), &body));
    }
    Ok(format!("Bağlantı başarılı · Model: {}", test_model))
}

#[tauri::command]
async fn fetch_market_data(symbol: String, range: String) -> Result<MarketSnapshot, String> {
    let symbol = symbol.trim().to_uppercase();
    if symbol.is_empty()
        || symbol.len() > 32
        || !symbol
            .chars()
            .all(|ch| ch.is_ascii_alphanumeric() || matches!(ch, '.' | '-' | '^' | '='))
    {
        return Err("Geçerli bir borsa sembolü girin. Örnek: THYAO.IS".to_string());
    }

    let selected_range = match range.as_str() {
        "5d" | "1mo" | "3mo" | "6mo" | "1y" | "2y" | "5y" => range.as_str(),
        _ => "3mo",
    };
    let fetch_range = match selected_range {
        "5d" | "1mo" | "3mo" => "6mo",
        "6mo" => "1y",
        "1y" => "2y",
        other => other,
    };
    let visible_bars = match selected_range {
        "5d" => 5,
        "1mo" => 22,
        "3mo" => 65,
        "6mo" => 130,
        "1y" => 260,
        "2y" => 520,
        _ => 1300,
    };

    let url = format!(
        "https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?range={fetch_range}&interval=1d"
    );
    let response = reqwest::Client::builder()
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 PiyasaPusula/0.1")
        .timeout(std::time::Duration::from_secs(15))
        .build()
        .map_err(|error| format!("Veri bağlantısı başlatılamadı: {error}"))?
        .get(url)
        .send()
        .await
        .map_err(|error| format!("Piyasa verisine ulaşılamadı: {error}"))?
        .error_for_status()
        .map_err(|error| format!("Veri sağlayıcı isteği reddetti: {error}"))?;

    let response = response
        .json::<YahooChartResponse>()
        .await
        .map_err(|error| format!("Piyasa verisi okunamadı: {error}"))?;

    if let Some(error) = response.chart.error {
        return Err(error
            .description
            .unwrap_or_else(|| "Bu sembol için veri bulunamadı.".to_string()));
    }

    let result = response
        .chart
        .result
        .into_iter()
        .next()
        .ok_or_else(|| format!("{symbol} için fiyat verisi bulunamadı."))?;
    let quote = result
        .indicators
        .quote
        .into_iter()
        .next()
        .ok_or_else(|| format!("{symbol} için mum verisi bulunamadı."))?;

    let mut raw = Vec::new();
    for (index, time) in result.timestamp.iter().copied().enumerate() {
        let Some(close) = quote.close.get(index).copied().flatten() else {
            continue;
        };
        let open = quote.open.get(index).copied().flatten().unwrap_or(close);
        let high = quote.high.get(index).copied().flatten().unwrap_or(close.max(open));
        let low = quote.low.get(index).copied().flatten().unwrap_or(close.min(open));
        let volume = quote.volume.get(index).copied().flatten().unwrap_or(0.0);
        raw.push((time, open, high, low, close, volume));
    }

    if raw.is_empty() {
        return Err(format!("{symbol} için kullanılabilir fiyat verisi yok."));
    }

    let closes: Vec<f64> = raw.iter().map(|bar| bar.4).collect();
    let sma20 = moving_average(&closes, 20);
    let sma50 = moving_average(&closes, 50);
    let ema12 = exponential_average(&closes, 12);
    let ema26 = exponential_average(&closes, 26);
    let macd: Vec<Option<f64>> = ema12
        .iter()
        .zip(&ema26)
        .map(|(fast, slow)| (*fast).zip(*slow).map(|(a, b)| a - b))
        .collect();
    let macd_signal = exponential_average_optional(&macd, 9);
    let rsi14 = relative_strength_index(&closes, 14);

    let candles: Vec<Candle> = raw
        .iter()
        .enumerate()
        .map(|(index, bar)| {
            let line = macd[index];
            let signal_line = macd_signal[index];
            Candle {
                time: bar.0,
                open: bar.1,
                high: bar.2,
                low: bar.3,
                close: bar.4,
                volume: bar.5,
                sma20: sma20[index],
                sma50: sma50[index],
                ema12: ema12[index],
                ema26: ema26[index],
                rsi14: rsi14[index],
                macd: line,
                macd_signal: signal_line,
                macd_histogram: line.zip(signal_line).map(|(a, b)| a - b),
            }
        })
        .collect();

    let latest = candles.last().ok_or_else(|| "Fiyat verisi boş.".to_string())?;
    let previous_close = candles
        .get(candles.len().saturating_sub(2))
        .map(|bar| bar.close)
        .unwrap_or(latest.close);
    let change = latest.close - previous_close;
    let change_percent = if previous_close.abs() > f64::EPSILON {
        change / previous_close * 100.0
    } else {
        0.0
    };
    let recent_volume = raw.iter().rev().take(20).map(|bar| bar.5).sum::<f64>();
    let avg_volume = recent_volume / raw.len().min(20) as f64;
    let volume_ratio = if avg_volume > 0.0 {
        Some(latest.volume / avg_volume)
    } else {
        None
    };

    let signal = score_signal(latest, volume_ratio);
    let visible_start_index = candles.len().saturating_sub(visible_bars);
    let visible_start_time = candles[visible_start_index].time;
    let mut signal_history = Vec::new();
    let mut previous_action = "HOLD";
    for (index, candle) in candles.iter().enumerate() {
        let first_volume_index = index.saturating_sub(19);
        let volume_window = &raw[first_volume_index..=index];
        let average_volume = volume_window.iter().map(|bar| bar.5).sum::<f64>()
            / volume_window.len() as f64;
        let candle_volume_ratio = if average_volume > 0.0 {
            Some(candle.volume / average_volume)
        } else {
            None
        };
        let candle_signal = score_signal(candle, candle_volume_ratio);
        if candle_signal.action != previous_action && candle_signal.action != "HOLD" {
            signal_history.push(SignalEvent {
                time: candle.time,
                action: candle_signal.action,
                score: candle_signal.score,
                price: candle.close,
            });
        }
        previous_action = candle_signal.action;
    }
    signal_history.retain(|event| event.time >= visible_start_time);
    let history_start = signal_history.len().saturating_sub(6);
    let signal_history = signal_history.split_off(history_start);
    let indicators = IndicatorSummary {
        rsi14: latest.rsi14,
        macd: latest.macd,
        macd_signal: latest.macd_signal,
        macd_histogram: latest.macd_histogram,
        sma20: latest.sma20,
        sma50: latest.sma50,
        ema12: latest.ema12,
        ema26: latest.ema26,
        volume_ratio,
        change,
        change_percent,
    };
    let candles = candles.into_iter().skip(visible_start_index).collect();
    let fetched_at = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_secs())
        .unwrap_or_default();
    let name = result.meta.short_name.unwrap_or_else(|| "Borsa aracı".to_string());
    let currency = result.meta.currency.unwrap_or_else(|| {
        if symbol.ends_with(".IS") {
            "TRY".to_string()
        } else {
            "—".to_string()
        }
    });

    Ok(MarketSnapshot {
        symbol: result.meta.symbol.unwrap_or(symbol),
        name,
        currency,
        exchange_timezone: result.meta.exchange_timezone,
        fetched_at,
        source: "Yahoo Finance",
        candles,
        signal,
        signal_history,
        indicators,
    })
}

fn moving_average(values: &[f64], period: usize) -> Vec<Option<f64>> {
    let mut result = vec![None; values.len()];
    if period == 0 || values.len() < period {
        return result;
    }
    let mut sum = 0.0;
    for (index, value) in values.iter().enumerate() {
        sum += *value;
        if index >= period {
            sum -= values[index - period];
        }
        if index + 1 >= period {
            result[index] = Some(sum / period as f64);
        }
    }
    result
}

fn exponential_average(values: &[f64], period: usize) -> Vec<Option<f64>> {
    exponential_average_optional(
        &values.iter().copied().map(Some).collect::<Vec<_>>(),
        period,
    )
}

fn exponential_average_optional(values: &[Option<f64>], period: usize) -> Vec<Option<f64>> {
    let mut result = vec![None; values.len()];
    if period == 0 {
        return result;
    }
    let alpha = 2.0 / (period as f64 + 1.0);
    let mut seed_sum = 0.0;
    let mut seed_count = 0usize;
    let mut previous: Option<f64> = None;

    for (index, value) in values.iter().enumerate() {
        let Some(value) = *value else { continue };
        let current = if let Some(previous) = previous {
            previous + alpha * (value - previous)
        } else {
            seed_sum += value;
            seed_count += 1;
            if seed_count < period {
                continue;
            }
            seed_sum / period as f64
        };
        previous = Some(current);
        result[index] = Some(current);
    }

    result
}

fn relative_strength_index(values: &[f64], period: usize) -> Vec<Option<f64>> {
    let mut result = vec![None; values.len()];
    if period == 0 || values.len() <= period {
        return result;
    }

    let mut average_gain = 0.0;
    let mut average_loss = 0.0;
    for index in 1..=period {
        let change = values[index] - values[index - 1];
        average_gain += change.max(0.0);
        average_loss += (-change).max(0.0);
    }
    average_gain /= period as f64;
    average_loss /= period as f64;
    result[period] = Some(rsi_value(average_gain, average_loss));

    for index in (period + 1)..values.len() {
        let change = values[index] - values[index - 1];
        average_gain = (average_gain * (period as f64 - 1.0) + change.max(0.0)) / period as f64;
        average_loss =
            (average_loss * (period as f64 - 1.0) + (-change).max(0.0)) / period as f64;
        result[index] = Some(rsi_value(average_gain, average_loss));
    }

    result
}

fn rsi_value(average_gain: f64, average_loss: f64) -> f64 {
    if average_loss <= f64::EPSILON {
        if average_gain <= f64::EPSILON {
            50.0
        } else {
            100.0
        }
    } else {
        100.0 - 100.0 / (1.0 + average_gain / average_loss)
    }
}

fn score_signal(latest: &Candle, volume_ratio: Option<f64>) -> Signal {
    let mut score = 0;
    let mut reasons = Vec::new();

    if let Some(rsi) = latest.rsi14 {
        if rsi < 35.0 {
            score += 1;
            reasons.push("RSI 35 altında".to_string());
        } else if rsi > 65.0 {
            score -= 1;
            reasons.push("RSI 65 üzerinde".to_string());
        }
    }
    if let (Some(fast), Some(slow)) = (latest.ema12, latest.ema26) {
        if fast >= slow {
            score += 1;
            reasons.push("EMA 12, EMA 26 üzerinde".to_string());
        } else {
            score -= 1;
            reasons.push("EMA 12, EMA 26 altında".to_string());
        }
    }
    if let (Some(line), Some(signal_line)) = (latest.macd, latest.macd_signal) {
        if line >= signal_line {
            score += 1;
            reasons.push("MACD sinyal çizgisinin üzerinde".to_string());
        } else {
            score -= 1;
            reasons.push("MACD sinyal çizgisinin altında".to_string());
        }
    }
    if let Some(average) = latest.sma20 {
        if latest.close >= average {
            score += 1;
            reasons.push("Fiyat 20 günlük ortalamanın üzerinde".to_string());
        } else {
            score -= 1;
            reasons.push("Fiyat 20 günlük ortalamanın altında".to_string());
        }
    }
    if volume_ratio.is_some_and(|ratio| ratio >= 1.4) {
        if latest.close >= latest.open {
            score += 1;
            reasons.push("Yükseliş yüksek hacimle destekleniyor".to_string());
        } else {
            score -= 1;
            reasons.push("Düşüş yüksek hacimle destekleniyor".to_string());
        }
    }
    if reasons.is_empty() {
        reasons.push("İndikatör hesaplamak için daha fazla veri gerekiyor".to_string());
    }

    let action = if score >= 2 {
        "BUY"
    } else if score <= -2 {
        "SELL"
    } else {
        "HOLD"
    };
    Signal {
        action,
        score,
        reasons,
    }
}

/// The window keeps a small log of failures next to the app data, so a problem
/// reported from a normal run can be read without developer tools.
#[tauri::command]
fn write_diagnostic(app: tauri::AppHandle, line: String) -> Result<(), String> {
    use std::io::Write;
    let directory = app
        .path()
        .app_log_dir()
        .map_err(|_| "günlük dizini bulunamadı".to_string())?;
    std::fs::create_dir_all(&directory).map_err(|_| "günlük dizini açılamadı".to_string())?;
    let mut file = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(directory.join("tanilama.log"))
        .map_err(|_| "günlük dosyası açılamadı".to_string())?;
    writeln!(file, "{}", line.chars().take(600).collect::<String>())
        .map_err(|_| "günlük dosyasına yazılamadı".to_string())
}

/// A small always-on-top window showing only the price and the score, for
/// keeping an eye on a symbol while working elsewhere.
#[tauri::command]
fn open_mini(app: tauri::AppHandle) -> Result<(), String> {
    use tauri::WebviewUrl;
    if let Some(window) = app.get_webview_window("mini") {
        let _ = window.show();
        let _ = window.set_focus();
        return Ok(());
    }
    tauri::WebviewWindowBuilder::new(&app, "mini", WebviewUrl::App("index.html?mini=1".into()))
        .title("Piyasa Pusula · mini")
        .inner_size(380.0, 480.0)
        .min_inner_size(320.0, 340.0)
        .resizable(true)
        .always_on_top(true)
        .build()
        .map_err(|error| error.to_string())?;
    Ok(())
}

/// Developer tools stay available while the app is built from source, which is
/// what F12 opens; a release build does nothing.
#[tauri::command]
fn open_devtools(window: tauri::WebviewWindow) {
    #[cfg(debug_assertions)]
    window.open_devtools();
}

/// A signed-in mail link opens the app through the registered `piyasapusula`
/// scheme, so the browser step disappears: the tokens arrive as the launch
/// argument and are handed to the frontend.
const APP_SCHEME: &str = "piyasapusula://";

struct AuthLink(std::sync::Mutex<Option<String>>);

fn auth_link_in(argv: &[String]) -> Option<String> {
    argv.iter()
        .find(|arg| arg.starts_with(APP_SCHEME))
        .cloned()
}

fn stash_auth_link(app: &tauri::AppHandle, link: String) {
    if let Some(state) = app.try_state::<AuthLink>() {
        if let Ok(mut pending) = state.0.lock() {
            *pending = Some(link.clone());
        }
    }
    let _ = app.emit("auth-link", link);
}

/// The frontend asks once on start-up whether the app was opened by a link.
#[tauri::command]
fn take_auth_link(state: tauri::State<'_, AuthLink>) -> Option<String> {
    state.0.lock().ok().and_then(|mut pending| pending.take())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default();
    // A second launch (a link click while the app is open) hands its argument
    // over instead of opening another window.
    #[cfg(desktop)]
    {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
            if let Some(link) = auth_link_in(&argv) {
                stash_auth_link(app, link);
            }
        }));
    }
    builder
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_notification::init())
        .manage(AuthLink(std::sync::Mutex::new(auth_link_in(
            &std::env::args().collect::<Vec<_>>(),
        ))))
        .setup(|app| {
            // The installer registers the scheme in a release build; during
            // development the registry entry is made here instead.
            #[cfg(any(target_os = "linux", all(debug_assertions, windows)))]
            {
                use tauri_plugin_deep_link::DeepLinkExt;
                if let Err(error) = app.deep_link().register_all() {
                    eprintln!("bağlantı şeması kaydedilemedi: {error}");
                }
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            take_auth_link,
            write_diagnostic,
            open_devtools,
            open_mini,
            fetch_market_data,
            fetch_intraday_candles,
            fetch_history,
            fetch_spot_quote,
            fetch_yahoo_intraday,
            list_ai_models,
            save_ai_key,
            remove_ai_key,
            ai_key_is_configured,
            analyze_live_market,
            test_ai_connection
        ])
        .run(tauri::generate_context!())
        .expect("Piyasa Pusula başlatılamadı");
}
