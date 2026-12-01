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

## Arayüz yerleşimi

Pencere kaydırmaz: sol pano, grafik, gösterge şeridi ve sağ kart aynı yüksekliği paylaşır; sağ kartta yalnız içerik listesi gerekirse kayar, AI analizi varsayılan olarak kapalı bir başlığa indirgenmiştir (tıklayınca açılır). Kısa pencerelerde (yükseklik ≤ 820 px) pazar notu ve puan açıklaması, ≤ 720 px'te AI kartı ve yasal not gizlenir; alt şerit hiçbir zaman pencerenin altında kalmaz. Küçük pencere (mini) yalnız fiyat, puan, kurulum listesi ve işlem planını gösterir, kaydırma çubuğu yoktur.

**Tema.** Ayarlar → Tema bölümünde dört koyu palet (Gece mavisi · varsayılan, Grafit, Orman, Bakır) ile Açık ve Sistem tercihi var; seçim `piyasa:theme` anahtarında saklanır ve grafik de aynı renk değişkenlerini okuduğu için mum, EMA ve ızgara renkleri birlikte değişir. Mum rengi varsayılan olarak "Temaya uy"dur: mumlar paletin `--up`/`--down` çiftini izler. Sabit bir şema (Yeşil/Kırmızı, Mavi/Kırmızı, Geleneksel) seçilirse renkler sabitlenir ve `piyasa:candles` anahtarında saklanır.

Yerleşim fikirleri [dannysmith/tauri-template](https://github.com/dannysmith/tauri-template) şablonundan alınmıştır: katlanabilir paneller, komut paleti (Ctrl+K ile sembol arama), kısa bildirimler ve pencere yönetimi. Şablonun React/shadcn yığını bu uygulamaya taşınmadı; yalnız yerleşim ve davranış örnek alındı.

## AI anahtarı

Ayarlar penceresinden uyumlu API anahtarını uygulamanın Windows Kimlik Bilgisi Yöneticisi'ne kaydedin. Uygulama anahtarı kaynak koduna yazmaz, web katmanına döndürmez. Sağlayıcı adresi `https://gpt.crax.lol/v1` olarak sabittir. Bağlantı denetimi anahtarın kabul edilmesini ve sağlayıcının model listesini doğrular. API anahtarının sağlayıcı hesabında kullanılabilir olduğundan emin olun.

AI analizi, [himself65/finance-skills](https://github.com/himself65/finance-skills) deposundaki `sepa-strategy` ve çoklu zaman dilimi kurallarından uyarlanmış bir kontrol listesiyle çalışır: sekiz koşullu trend şablonu (50/150/200 günlük ortalamalar, 200'ün eğimi, 52 haftalık konum), pivot kırılımı ve 1,5 kat hacim şartı, en az 2:1 ödül/risk ve risk yüzdesine dayalı adet hesabı. Günlük mumlardan hesaplanan bu tablo istekte modele gönderilir; ölçülemeyen madde (göreli güç) "ölçülmüyor" olarak işaretlenir ve modelden uydurması istenmez.

## Geri test deposu (Supabase)

Geri test, seçili sembolün son 5.000 mumunu sırayla oynatır; FVG, order block, arz/talep, EMA 9/21, RSI 14, MACD ve VWAP kurulumlarını aynı ATR stopu ve 2R hedefiyle ölçer. Ölçülen ortalama R, canlı işlem puanında kurulum ağırlığına dönüşür; aynı mumda iki seviye de görülürse işlem zarar sayılır ve pozisyonlar üst üste binmez.

Öğrenilen profiller Supabase'teki `public.backtest_runs` tablosunda tutulur. Her cihaz açılışta **anonim Supabase oturumu** açar (JWT) ve Row Level Security her satırı `auth.uid()` ile o cihazın kullanıcısına bağlar: publishable anahtarı tek başına ne satır okur ne satır yazar, bir cihaz diğerinin kaydını göremez veya değiştiremez.

Kurulum:

1. **Authentication → Providers → Anonymous sign-ins** anahtarını açın.
2. **Kurulum:** **SQL Editor**'de [supabase/reset.sql](supabase/reset.sql) dosyasını çalıştırın. Var olan uygulama tablolarını silip güncel şemayla baştan kurar; başka dosya gerekmez (önceki kayıtlar silinir). Veriyi koruyarak yalnız paylaşım politikalarını eklemek için [supabase/global.sql](supabase/global.sql) dosyasını çalıştırın.
Satırlar veritabanında `CHECK` kısıtlarıyla korunur: sembol deseni, mum aralığı listesi, işlem/mum sayısı aralıkları, ortalama R sınırı ve `systems` alanının nesne olması. Uygulama aynı kuralları göndermeden önce ve çekerken de uygular. Kayıt silme politikası ve sinyal günlüğü tablosu `reset.sql` içinde gelir; tek tek migration dosyası yoktur.

3. Proje URL'si ve **publishable** anahtar (`sb_publishable_…`) uygulamada gömülüdür; ayardan girilmez ve değiştirilemez. Başka bir projeye taşımak için `src/app.js` içindeki `supabaseProject` sabitini güncelleyin. Secret/service_role anahtarı hiçbir yerde kullanılmaz.

Oturum belirteci cihazın yerel deposunda tutulur ve süresi dolunca yenilenir. Giriş yapılmayan cihazlar anonim kullanıcı olarak kendi havuzlarını kullanır.

**Ortak hesap (e-posta bağlantısı).** Ayarlar → Uygulama → Hesap bölümünde e-postayı girip **Bağlantı gönder**'e basın, gelen e-postadaki bağlantıya tıklayın: uygulama açılır ve giriş kendiliğinden tamamlanır. Aynı e-posta ile giriş yapan tüm cihazlar aynı `auth.uid()` altında toplanır ve tek havuzu paylaşır. Kod girme adımı yoktur.

Bağlantının uygulamayı açması için uygulama `piyasapusula://auth/callback` şemasını işletim sistemine kaydeder (kurulumda, geliştirmede açılışta) ve uygulama zaten açıksa ikinci pencere açılmaz, mevcut pencereye oturum verilir. Supabase'de **Authentication → URL Configuration → Redirect URLs** listesinde `piyasapusula://auth/callback` bulunmalıdır; yoksa Supabase Site URL'ye döner ve bağlantı tarayıcıda açılır (o durumda adres çubuğundaki `…/#access_token=…` adresini de uygulama okur).

**Oturumu kapat** cihazı yeniden anonim oturuma döndürür. Hesaba geçerken cihazın anonim havuzu hesaba taşınmaz, yerel önbellek yeni sahibinin kayıtlarıyla yeniden kurulur.

Kayıtlar uygulama açılışında, Ayarlar veya geri test paneli açıldığında, pencereye geri dönüldüğünde ve 5 dakikada bir çekilir; istekler aynı anda tek çekme ve en fazla 2 dakikada bir olacak şekilde sınırlanır, böylece pencere değiştirmek projeye istek yağdırmaz.

**Öğrenme ve ölçüm.** Test, geçmişin son %30'unu öğrenmeden ayırır: kurulum ağırlığı eski %70'te öğrenilir, yeni %30'da tutmadıysa ağırlık 1'e çekilir. Panel her kurulum için ortalama R, isabet, kâr faktörü, en derin düşüş ve kümülatif R eğrisini gösterir; 30 işlemin altındaki satırlar "örneklem az" etiketiyle soluk çizilir. **İzleme listesini tara** aynı testi listedeki 12 kripto/emtia sembolü için sırayla çalıştırır ve kurulumları toplam işlem üzerinden sıralar.

**Ortak havuz.** Tabloların okunması tüm oturumlara açıktır ([supabase/global.sql](supabase/global.sql)): uygulama kendi kayıtlarının yanında diğer kullanıcıların geri test sonuçlarını da görür ve ağırlıkları bu ortak havuzdan öğrenir. Yazma, güncelleme ve silme yalnız satırın sahibinde kalır, yani kimse başkasının kaydını değiştiremez. Satırlarda kişisel veri yoktur: sembol, aralık, sonuç, puan, fiyat ve rastgele cihaz kimliği. Ortak havuzdaki satır sayısı ve cihaz sayısı Ayarlar → Yöntem bölümünde görünür.

**Sinyal günlüğü.** Her yeni AL/SAT sinyali `public.signal_log` tablosuna yazılır (sembol, aralık, puan, fiyat, ATR riski, uyumlu kurulumlar). Sinyal 12 mum sonra o sembolde ölçülür: lehte `win`, aleyhte `loss`, nötr `flat` ve R cinsinden sonucu yazılır. Ayarlar → Test sonuçları bölümünde toplam isabet ve sinyal başına ortalama R görünür; ağırlıkların gerçek sonuçla karşılaştırılması buradan yapılır. Uygulama kapalıyken olgunlaşan sinyaller açılışta geçmiş mumlardan geriye dönük puanlanır, böylece ölçüm yalnız ekran başında beklenen sinyallere kalmaz; "Sinyalleri CSV indir" ile tüm günlük indirilebilir.

**Maliyet ve duyarlılık.** Geri test her işleme iki yönlü komisyon (%0,05) ve kayma (%0,02) düşer; sonuçlar komşu stop/hedef ayarlarında (1,0/2R, 1,2/1,5R, 1,5/2R) tekrarlanır ve yalnız bir ayarda iyi görünen kurulum "kırılgan" diye işaretlenir. Tarama sonuçlarında ayrıca **etkin örnek** gösterilir: birlikte hareket eden semboller (BTC/ETH gibi majörler, altcoinler, metaller) tek gözlem sayılır.

**Üst aralık filtresi.** Canlı puan, bir üst zaman aralığının (ör. 5 dk grafikte 1 saat) EMA 21/50 yönünü de tartar; ters yöndeki sinyalin puanı düşer. Veri 5 dakikalık önbellekten okunur.

**İşlem planı.** AL/SAT sinyalinde giriş, ATR stopu, 2R hedefi ve girdiğin hesap büyüklüğü/risk yüzdesine göre adet hesabı puan kartının altında görünür.

**Bildirim.** Yeni bir sinyal geldiğinde ve eklediğin fiyat seviyesine gelindiğinde Windows bildirimi çıkar (aynı sembol/aralık/yön için en fazla 10 dakikada bir). Bildirim izni ilk seferde istenir. Fiyat uyarıları Ayarlar → Piyasa bölümünden eklenir.

**Küçük pencere.** Ayarlar → Pencere bölümünden yalnız fiyat, puan ve işlem planını gösteren, üstte kalan küçük bir pencere açılabilir.

**Tanılama.** Son 200 hata/uyarı pencerede tutulur, Ayarlar → Tanılama bölümünde listelenir ve `tanilama.log` dosyasına eklenir (Windows'ta `%LOCALAPPDATA%\com.piyasapusula.desktop\logs`). Geliştirme derlemesinde F12 geliştirici araçlarını açar.

**BIST takvimi.** Borsa İstanbul resmî tatilleri ve 13:00'te kapanan yarım günler [src/shared.js](src/shared.js) içindeki listede tutulur; liste her yıl güncellenmelidir. Canlı Yahoo verisi geldiğinde seans bilgisi sağlayıcının kendi bayrağına bırakılır.

Bağlantı yoksa uygulama yerel kayıtla çalışmaya devam eder; sonraki açılışta Supabase'teki daha yeni kayıtlar yerel kayıtların üzerine yazılır. Mum geçmişi saklanmaz, her test çalışmasında sağlayıcıdan yeniden çekilir. Masaüstü uygulamasının CSP'si yalnızca `https://*.supabase.co` adreslerine izin verir.

## GitHub güncelleyicisi

`.github/workflows/release.yml`, `v*` etiketleri gönderildiğinde Windows yükleyicisini derler, imzalı updater dosyalarını üretir ve GitHub Release'e `latest.json` ile yükler. Tauri updater imza doğrulamasını zorunlu tutar.

**Sürüm notları.** `scripts/release-notes.mjs`, bir önceki etiketten bu yana gelen commit başlıklarını toplayıp release gövdesini üretir; workflow bunu `RELEASE_BODY` olarak `tauri-action`'a verir. Aynı metin `latest.json` içindeki `notes` alanına da yazıldığı için güncelleme diyaloğunda o sürümde ne değiştiği görünür. Notların doğru çıkması için checkout `fetch-depth: 0` ile tüm geçmişi indirir.

İlk release öncesinde GitHub deposunun **Settings → Secrets and variables → Actions** bölümüne `TAURI_SIGNING_PRIVATE_KEY` adlı Actions secret ekleyin. Yerel imza anahtarı `C:\Users\user\.tauri\piyasa-pusula.key` konumunda oluşturulur; dosyayı repoya eklemeyin veya paylaşmayın. Anahtar içeriğini secret alanına girin. Anahtarı kaybederseniz mevcut kurulumlara güncelleme imzalayamazsınız. Sonra kaynak koduyla birlikte yeni sürüm etiketini (`v1.1.0` gibi) gönderin; workflow Release, imzalı yükleyiciler ve `latest.json` dosyasını oluşturur. İmza public key'i uygulama yapılandırmasında yer alır. Kurulu uygulama açılıştan 5 saniye sonra `https://github.com/thecloudyy/Piyasa-Pusula/releases/latest/download/latest.json` adresini sessizce denetler; yeni sürüm varsa Güncelle düğmesi etkinleşir.

Sürüm tek yerde tutulur: `src-tauri/tauri.conf.json`. Numara değiştikten sonra `npm run version:sync` çalıştırın; script aynı değeri `package.json`, `package-lock.json` ve `src-tauri/Cargo.toml` dosyalarına yazar, hangi dosyanın değiştiğini listeler. Ayarlar'daki sürüm etiketi HTML'de tutulmaz: pencere açılışta numarayı Tauri API'sinden (`getVersion`) okur, yani ayrıca güncellenecek bir kopya yoktur. `Cargo.lock` derlemede kendiliğinden güncellenir. Release workflow'u derlemeden önce `npm run version:check` çalıştırır; dosyalardan biri geride kalmışsa build başarısız olur, yani yanlış numaralı release çıkmaz.

## Geliştirme ve derleme

Ön koşullar: Rust stable, Node.js, Windows C++ build tools ve WebView2.

```powershell
npm install
npm run dev
npm test
```

`npm test`, `src/shared.js` içindeki saf mantığı (kayıt doğrulama, giriş bağlantısı biçimi, aralık eşlemesi, walk-forward bölmesi, ağırlık hesabı, sermaye eğrisi, tarama sıralaması) Node'un test çalıştırıcısıyla doğrular.

Windows masaüstü kurulum dosyalarını üretmek için:

```powershell
npm run build
```

Tauri yapılandırması çıktı olarak MSI ve NSIS paketleri üretir. Paket dosyaları `src-tauri/target/release/bundle/` altında bulunur.

## Yayın öncesi kontrol listesi

Kurulum paketi hiç denenmeden sürüm yayınlanmamalı. Temiz bir makinede şunlar kontrol edilmelidir:

1. Paket kurulumu `piyasapusula` şemasını kayıt defterine yazıyor mu, e-posta bağlantısı uygulamayı açıyor mu?
2. Uygulama açıkken bağlantıya tıklanınca ikinci pencere açılmıyor, mevcut pencere oturumu alıyor mu?
3. `latest.json` adresi ve imza doğrulaması güncelleyiciyi çalıştırıyor mu?
4. Bildirim izni ilk sinyalde isteniyor mu, reddedilince sessiz kalıyor mu?
5. Tanılama günlüğü `%LOCALAPPDATA%\com.piyasapusula.desktop\logs\tanilama.log` altında oluşuyor mu?
6. Supabase tabloları (`backtest_runs`, `signal_log`) ve silme politikası yeni projede kuruldu mu?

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
