# Piyasa Pusula

Rust + Tauri masaüstü terminali. Altın spot piyasasında TradingView kotasyonunu, kripto ve Bybit TradFi perpetual altın/gümüş piyasalarında canlı mumları; BIST ve bilinen dünya endekslerinde Yahoo Finance'in gecikmeli gün içi verisini gösterir. Teknik indikatör veya ICT analizi seçilebilir. Emir göndermez.

## Özellikler

- Binance Spot ve Bybit lineer piyasa REST + WebSocket akışları
- BTC, ETH, SOL, XRP, BNB, DOGE, ADA, AVAX, LINK, TON; arama alanından diğer USDT kripto sembollerini ekleme
- Varsayılan enstrüman TradingView spot XAU/USD kotasyonudur (OANDA:XAUUSD); fiyat tradingview.com/chart/?symbol=OANDA%3AXAUUSD ekranındaki fiyatla aynıdır ve 5 saniyede yenilenir
- Bybit 7/24 TradFi perpetual piyasasında XAUUSDT (altın) ve XAGUSDT (gümüş); XAUUSD ve GOLD spot altını, XAUUSDT ise Bybit perp sözleşmesini açar
- Spot altın grafiği 7/24 işlem gören XAUT/USDT altın tokeninden çizilir; spot piyasa kapalıyken iki kotasyon birkaç dolar ayrışabilir
- Nasdaq 100/US100, S&P 500/US500, Dow Jones/US30, Nasdaq Composite, Russell 2000, FTSE 100/UK100, DAX/GER40, Nikkei 225/JP225 ve Hang Seng/HK50
- Yahoo Finance'ten BIST hisseleri ve endeksler için gecikmeli 1, 5, 15, 30 dakika, 1 saat ve günlük mumlar; veriler 60 saniyede yenilenir
- Kripto ve madenlerde 1, 3, 5, 15, 30 dakika ile 1 ve 4 saatlik mumlar; varsayılan 1 dakika
- Teknik analiz (EMA, RSI, MACD, VWAP, hacim ve kırılım) veya ICT (BOS, likidite süpürmesi, FVG ve order block)
- İşlem ufku seçimi: scalp, kısa vade, gün içi, uzun vade ve swing
- Canlı tick geldikten sonra hesaplanan AL / SAT / BEKLE puanı; bağlantı eski kaldığında puan devre dışı
- TradingView Lightweight Charts mum grafiği
- AI sağlayıcısından doğrulanan model listesi; API anahtarı Windows Kimlik Bilgisi Yöneticisi'nde tutulur
- Seçilen enstrümanın borsa seansı açık/kapalı bilgisi; Yahoo seans verisi veya saat dilimi bazlı borsa saati
- GitHub Releases'ten imza doğrulamalı güncelleme denetimi ve kurulumu

## Gün içi ve geçmiş mumlar

Canlı kripto ve maden puanı, yeni WebSocket tick'leri geldikçe yeniden hesaplanır. Başlangıçta çizilen son mumlar yalnızca indikatör/ICT bağlamı oluşturur; eski sinyaller puan gibi sunulmaz. Canlı akış eskirse puan ve AI düğmesi devre dışı kalır.

BIST ve dünya endeksleri Yahoo Finance'ten alınır; Yahoo verisi gecikmeli olduğundan bu enstrümanlarda gerçek zamanlı puan ve AI analizi kapalıdır. Piyasa açık/kapalı rozeti bu kaynakların seans bilgisini kullanır; kaynak seans bilgisi yoksa borsa saat dilimi takvimine göre tahmin verir, tatilleri doğrulayamaz. Kripto ve Bybit XAUUSDT/XAGUSDT perpetual sözleşmeleri 7/24 işlem görür. Bybit XAUUSDT/XAGUSDT sözleşmeleri spot XAU/USD veya XAG/USD fiyatı değildir; spot altın kotasyonu ayrı bir TradingView enstrümanıdır. Kaynaklar arasında piyasa kapsamı ve fiyat farkları olabilir.

## AI anahtarı

Ayarlar penceresinden uyumlu API anahtarını uygulamanın Windows Kimlik Bilgisi Yöneticisi'ne kaydedin. Uygulama anahtarı kaynak koduna yazmaz, web katmanına döndürmez. Sağlayıcı adresi `https://gpt.crax.lol/v1` olarak sabittir. Bağlantı denetimi anahtarın kabul edilmesini ve sağlayıcının model listesini doğrular. API anahtarının sağlayıcı hesabında kullanılabilir olduğundan emin olun.

## Geri test deposu (Supabase)

Geri test, seçili sembolün son 5.000 mumunu sırayla oynatır; FVG, order block, arz/talep, EMA 9/21, RSI 14, MACD ve VWAP kurulumlarını aynı ATR stopu ve 2R hedefiyle ölçer. Ölçülen ortalama R, canlı işlem puanında kurulum ağırlığına dönüşür; aynı mumda iki seviye de görülürse işlem zarar sayılır ve pozisyonlar üst üste binmez.

Öğrenilen profiller Supabase'teki `public.backtest_runs` tablosunda tutulur. Her cihaz açılışta **anonim Supabase oturumu** açar (JWT) ve Row Level Security her satırı `auth.uid()` ile o cihazın kullanıcısına bağlar: publishable anahtarı tek başına ne satır okur ne satır yazar, bir cihaz diğerinin kaydını göremez veya değiştiremez.

Kurulum:

1. **Authentication → Providers → Anonymous sign-ins** anahtarını açın.
2. **SQL Editor**'de [supabase/schema.sql](supabase/schema.sql) dosyasını çalıştırın. Tabloyu daha önce oluşturduysanız [supabase/migrate-auth.sql](supabase/migrate-auth.sql) dosyasını çalıştırın; sahipsiz eski satırlar RLS yüzünden görünmez olur.
Satırlar veritabanında `CHECK` kısıtlarıyla korunur: sembol deseni, mum aralığı listesi, işlem/mum sayısı aralıkları, ortalama R sınırı ve `systems` alanının nesne olması. Uygulama aynı kuralları göndermeden önce ve çekerken de uygular; geçersiz eski satırlar için [supabase/migrate-validation.sql](supabase/migrate-validation.sql) dosyasını çalıştırın.

3. Proje URL'si ve **publishable** anahtar (`sb_publishable_…`) uygulamada gömülüdür; ayardan girilmez ve değiştirilemez. Başka bir projeye taşımak için `src/app.js` içindeki `supabaseProject` sabitini güncelleyin. Secret/service_role anahtarı hiçbir yerde kullanılmaz.

Oturum belirteci cihazın yerel deposunda tutulur ve süresi dolunca yenilenir. Giriş yapılmayan cihazlar anonim kullanıcı olarak kendi havuzlarını kullanır.

**Ortak hesap (e-posta kodu).** Ayarlar → Uygulama → Ortak hesap bölümünde e-posta girip **Kod gönder**'e basın, e-postadaki 6 haneli kodu (ya da bağlantının tamamını) **Kodu doğrula** ile onaylayın. Aynı e-posta ile giriş yapan tüm cihazlar aynı `auth.uid()` altında toplanır ve tek havuzu paylaşır.

**Bağlantıya tıklayarak giriş.** Uygulama `piyasapusula://auth/callback` şemasını işletim sistemine kaydeder (kurulumda, geliştirmede açılışta), bu yüzden e-postadaki bağlantıya tıklamak uygulamayı açar ve giriş orada tamamlanır; uygulama zaten açıksa ikinci pencere açılmaz, mevcut pencereye oturum verilir. Bunun çalışması için Supabase'de **Authentication → URL Configuration → Redirect URLs** listesine `piyasapusula://auth/callback` eklenmelidir; eklenmezse Supabase Site URL'ye döner ve bağlantı tarayıcıda açılır (o zaman adres çubuğundaki `…/#access_token=…` adresini kod alanına yapıştırmak da girişi tamamlar).

E-postada 6 haneli kod da görmek için **Authentication → Emails** altındaki **Confirm signup** ve **Magic Link** şablonlarına `{{ .Token }}` ekleyin: yeni adresler "Confirm signup", mevcut adresler "Magic Link" şablonunu alır. Kod, bağlantının tamamı ve bağlantının düştüğü adres kod alanına yapıştırılabilir (uygulama `type=signup`/`magiclink` ayrımını kendisi yapar).

**Oturumu kapat** cihazı yeniden anonim oturuma döndürür. Hesaba geçerken cihazın anonim havuzu hesaba taşınmaz, yerel önbellek yeni sahibinin kayıtlarıyla yeniden kurulur.

Kayıtlar uygulama açılışında, Ayarlar veya geri test paneli açıldığında, pencereye geri dönüldüğünde ve 5 dakikada bir çekilir; istekler aynı anda tek çekme ve en fazla 2 dakikada bir olacak şekilde sınırlanır, böylece pencere değiştirmek projeye istek yağdırmaz.

Bağlantı yoksa uygulama yerel kayıtla çalışmaya devam eder; sonraki açılışta Supabase'teki daha yeni kayıtlar yerel kayıtların üzerine yazılır. Mum geçmişi saklanmaz, her test çalışmasında sağlayıcıdan yeniden çekilir. Masaüstü uygulamasının CSP'si yalnızca `https://*.supabase.co` adreslerine izin verir.

## GitHub güncelleyicisi

`.github/workflows/release.yml`, `v*` etiketleri gönderildiğinde Windows yükleyicisini derler, imzalı updater dosyalarını üretir ve GitHub Release'e `latest.json` ile yükler. Tauri updater imza doğrulamasını zorunlu tutar.

İlk release öncesinde GitHub deposunun **Settings → Secrets and variables → Actions** bölümüne `TAURI_SIGNING_PRIVATE_KEY` adlı Actions secret ekleyin. Yerel imza anahtarı `C:\Users\user\.tauri\piyasa-pusula.key` konumunda oluşturulur; dosyayı repoya eklemeyin veya paylaşmayın. Anahtar içeriğini secret alanına girin. Anahtarı kaybederseniz mevcut kurulumlara güncelleme imzalayamazsınız. Sonra kaynak koduyla birlikte `v1.0.0` etiketi gönderin; workflow Release ve `latest.json` dosyasını oluşturur. İmza public key'i uygulama yapılandırmasında yer alır.

## Geliştirme ve derleme

Ön koşullar: Rust stable, Node.js, Windows C++ build tools ve WebView2.

```powershell
npm install
npm run dev
```

Windows masaüstü kurulum dosyalarını üretmek için:

```powershell
npm run build
```

Tauri yapılandırması çıktı olarak MSI ve NSIS paketleri üretir. Paket dosyaları `src-tauri/target/release/bundle/` altında bulunur.

## Kullanılan sağlayıcılar

- Binance Spot REST ve kline WebSocket
- Bybit lineer piyasa REST ve kline WebSocket
- TradingView scanner REST (spot XAU/USD kotasyonu)
- Yahoo Finance gecikmeli BIST ve endeks gün içi verisi
- Kullanıcı tarafından seçilen OpenAI uyumlu AI sağlayıcısı
- GitHub Releases imzalı Tauri updater

## Üçüncü taraf bildirimi

Grafik bileşeni TradingView Lightweight Charts™ kullanır. Uygulama içi bildirim ve kaynak metni [NOTICE](NOTICE) dosyasındadır.

Piyasa akışları, API kotaları, erişilebilirlik ve sembol listelemeleri sağlayıcılara bağlıdır. Puan bir olasılık veya getiri vaadi değildir; uygulama finansal emir iletmez.
