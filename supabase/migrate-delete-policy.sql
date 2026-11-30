-- Piyasa Pusula · kayıt silme izni
-- Uygulamadaki "Bu sembolün kaydını sil" düğmesi satırı hem yerelde hem
-- Supabase'de siler; bunun için sahibine delete izni gerekir. Idempotent.

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'backtest_runs'
      and policyname = 'owners delete their runs'
  ) then
    create policy "owners delete their runs"
      on public.backtest_runs for delete
      to authenticated
      using (auth.uid() = user_id);
  end if;
end $$;
