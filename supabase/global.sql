-- Piyasa Pusula · paylaşılan (global) havuz
-- SQL Editor'de bir kez çalıştırın. Sıfırdan kurulum için reset.sql bunu zaten içerir.
--
-- Okuma herkese açılır: uygulama kurulumun kendi kayıtlarıyla birlikte diğer
-- kullanıcıların geri test sonuçlarını ve sinyallerini de görür, ağırlıkları
-- ortak havuzdan öğrenir. Yazma/güncelleme/silme yalnız satırın sahibinde kalır,
-- böylece kimse başkasının kaydını değiştiremez.
--
-- Not: anonim oturumlar da `authenticated` rolüdür. Satırlarda kişisel veri yoktur
-- (sembol, aralık, sonuç, puan, fiyat ve rastgele cihaz kimliği).

drop policy if exists "owners read their runs" on public.backtest_runs;
drop policy if exists "everyone reads shared runs" on public.backtest_runs;
create policy "everyone reads shared runs"
  on public.backtest_runs for select
  to authenticated
  using (true);

drop policy if exists "owners read their signals" on public.signal_log;
drop policy if exists "everyone reads shared signals" on public.signal_log;
create policy "everyone reads shared signals"
  on public.signal_log for select
  to authenticated
  using (true);

-- Ortak havuzu tek sorguda özetlemek için görünüm: sembol/aralık başına en yeni
-- kayıt kimden geldiğine bakılmaksızın.
create or replace view public.latest_backtest_runs
with (security_invoker = true) as
select distinct on (symbol, interval)
  symbol, interval, best, avg_r, trades, candles, systems, tested_at, device
from public.backtest_runs
order by symbol, interval, tested_at desc;

grant select on public.latest_backtest_runs to authenticated;
