create table if not exists public.treasury_swaps (
  id                     uuid        not null primary key,
  tenant_id              uuid        not null references public.tenants (id) on delete cascade,
  swap_number            bigint      not null,
  date                   timestamptz not null,
  source_account_id      uuid        not null references public.accounts (id) on delete restrict,
  source_currency        text        not null,
  source_amount_minor    bigint      not null,
  target_account_id      uuid        not null references public.accounts (id) on delete restrict,
  target_currency        text        not null,
  target_amount_minor    bigint      not null,
  fee_account_id         uuid        not null references public.accounts (id) on delete restrict,
  fee_amount_minor       bigint      not null default 0,
  exchange_rate_scaled   bigint      not null,
  counterparty_reference text        not null,
  operator_user_id       uuid        not null,
  description            text        not null,
  journal_entry_id       uuid        not null references public.journal_entries (id) on delete restrict,
  status                 text        not null default 'COMPLETED',
  created_at             timestamptz not null default now()
);

create unique index if not exists treasury_swaps_tenant_swap_number_key
  on public.treasury_swaps (tenant_id, swap_number);

create index if not exists treasury_swaps_tenant_date_idx
  on public.treasury_swaps (tenant_id, date desc);

create index if not exists treasury_swaps_tenant_journal_idx
  on public.treasury_swaps (tenant_id, journal_entry_id);

grant select, insert, update, delete on
  public.treasury_swaps
  to authenticated;

do $$
declare
  t text := 'treasury_swaps';
begin
  execute format('alter table public.%I enable row level security', t);
  execute format('alter table public.%I force row level security', t);

  execute format('drop policy if exists %I on public.%I', t || '_select', t);
  execute format($f$
    create policy %I on public.%I for select to authenticated
      using (tenant_id = app.current_tenant() and app.is_member())
  $f$, t || '_select', t);

  execute format('drop policy if exists %I on public.%I', t || '_insert', t);
  execute format($f$
    create policy %I on public.%I for insert to authenticated
      with check (tenant_id = app.current_tenant() and app.can_write())
  $f$, t || '_insert', t);

  execute format('drop policy if exists %I on public.%I', t || '_update', t);
  execute format($f$
    create policy %I on public.%I for update to authenticated
      using (tenant_id = app.current_tenant() and app.can_write())
      with check (tenant_id = app.current_tenant() and app.can_write())
  $f$, t || '_update', t);

  execute format('drop policy if exists %I on public.%I', t || '_delete', t);
  execute format($f$
    create policy %I on public.%I for delete to authenticated
      using (tenant_id = app.current_tenant() and app.can_write())
  $f$, t || '_delete', t);

  execute format('drop trigger if exists trg_guard_demo_template on public.%I', t);
  execute format($f$
    create trigger trg_guard_demo_template
      before insert or update or delete on public.%I
      for each row execute function app.guard_demo_template()
  $f$, t);
end;
$$;
