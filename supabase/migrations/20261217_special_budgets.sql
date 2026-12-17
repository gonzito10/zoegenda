-- Presupuestos especiales (vacaciones, obra, etc.). Solo agrega: no modifica datos existentes.
create table public.special_budgets (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  name text not null,
  icon text not null default '🏖️',
  amount numeric not null check (amount > 0),
  category_limits jsonb not null default '{}'::jsonb,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.special_budgets (group_id);
alter table public.special_budgets enable row level security;
create policy "members" on public.special_budgets for all to authenticated
  using (exists (select 1 from public.group_members m where m.group_id = special_budgets.group_id and m.user_id = (select auth.uid())))
  with check (exists (select 1 from public.group_members m where m.group_id = special_budgets.group_id and m.user_id = (select auth.uid())));

-- Si se elimina un presupuesto, sus gastos quedan y vuelven al mensual
alter table public.expenses add column special_budget_id uuid references public.special_budgets(id) on delete set null;
create index on public.expenses (special_budget_id);

alter publication supabase_realtime add table public.special_budgets;
