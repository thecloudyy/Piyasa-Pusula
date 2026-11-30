-- Piyasa Pusula · var olan backtest_runs tablosunu sahipliğe geçirir.
-- schema.sql'in ilk sürümüyle oluşturulmuş tablolar için SQL Editor'de bir kez
-- çalıştırın. Authentication → Providers → Anonymous sign-ins açık olmalı.

alter table public.backtest_runs
  add column if not exists user_id uuid default auth.uid() references auth.users (id) on delete cascade;

alter table public.backtest_runs drop constraint if exists backtest_runs_device_symbol_interval_key;
alter table public.backtest_runs drop constraint if exists backtest_runs_user_id_symbol_interval_key;

alter table public.backtest_runs
  add constraint backtest_runs_user_id_symbol_interval_key unique (user_id, symbol, interval);

drop policy if exists "backtest runs are readable" on public.backtest_runs;
drop policy if exists "backtest runs are writable" on public.backtest_runs;
drop policy if exists "backtest runs are updatable" on public.backtest_runs;
drop policy if exists "owners read their runs" on public.backtest_runs;
drop policy if exists "owners write their runs" on public.backtest_runs;
drop policy if exists "owners update their runs" on public.backtest_runs;

create policy "owners read their runs"
  on public.backtest_runs for select
  to authenticated
  using (auth.uid() = user_id);

create policy "owners write their runs"
  on public.backtest_runs for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "owners update their runs"
  on public.backtest_runs for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Sahipsiz eski satırlar (user_id null) RLS yüzünden hiçbir istemciye görünmez.
-- Tamamen silmek isterseniz:
-- delete from public.backtest_runs where user_id is null;
