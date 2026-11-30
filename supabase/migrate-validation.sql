-- Piyasa Pusula · geçersiz kayıtları temizler ve bir daha yazılmasını engeller.
-- SQL Editor'de bir kez çalıştırın. Idempotenttir: tekrar çalıştırmak zarar vermez.

-- 1) Sahipsiz (eski, user_id'siz) satırlar: RLS yüzünden zaten görünmezler.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'backtest_runs' and column_name = 'user_id'
  ) then
    execute 'delete from public.backtest_runs where user_id is null';
  end if;
end $$;

-- 2) Kural dışı satırları sil (sembol, aralık, sayılar, jsonb şekli).
delete from public.backtest_runs
where symbol !~ '^[A-Z0-9.^=_-]{1,32}$'
   or interval not in ('1m', '3m', '5m', '15m', '30m', '1h', '4h', '1d')
   or (best is not null and (length(best) < 1 or length(best) > 40))
   or (avg_r is not null and (avg_r < -10 or avg_r > 10))
   or trades < 0 or trades > 100000
   or candles < 1 or candles > 20000
   or jsonb_typeof(systems) <> 'object'
   or (device is not null and length(device) > 64);

-- 3) Aynı kuralları tabloya kilit olarak koy.
alter table public.backtest_runs drop constraint if exists backtest_runs_device_check;
alter table public.backtest_runs drop constraint if exists backtest_runs_symbol_check;
alter table public.backtest_runs drop constraint if exists backtest_runs_interval_check;
alter table public.backtest_runs drop constraint if exists backtest_runs_best_check;
alter table public.backtest_runs drop constraint if exists backtest_runs_avg_r_check;
alter table public.backtest_runs drop constraint if exists backtest_runs_trades_check;
alter table public.backtest_runs drop constraint if exists backtest_runs_candles_check;
alter table public.backtest_runs drop constraint if exists backtest_runs_systems_check;

alter table public.backtest_runs
  add constraint backtest_runs_device_check check (device is null or length(device) <= 64),
  add constraint backtest_runs_symbol_check check (symbol ~ '^[A-Z0-9.^=_-]{1,32}$'),
  add constraint backtest_runs_interval_check check (interval in ('1m', '3m', '5m', '15m', '30m', '1h', '4h', '1d')),
  add constraint backtest_runs_best_check check (best is null or length(best) between 1 and 40),
  add constraint backtest_runs_avg_r_check check (avg_r is null or avg_r between -10 and 10),
  add constraint backtest_runs_trades_check check (trades between 0 and 100000),
  add constraint backtest_runs_candles_check check (candles between 1 and 20000),
  add constraint backtest_runs_systems_check check (jsonb_typeof(systems) = 'object');
