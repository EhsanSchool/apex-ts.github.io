-- FINORA database schema for Supabase (PostgreSQL)
-- Run this entire script in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.businesses (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 name text not null default 'کسب‌وکار من',
 description text,
 initial_capital bigint not null default 0 check (initial_capital >= 0),
 allocation_percent numeric(5,2) not null default 30 check (allocation_percent between 0 and 100),
 created_at timestamptz not null default now()
);
create table if not exists public.employees (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 full_name text not null,
 phone text,
 job_title text,
 employee_code text,
 join_date date,
 monthly_salary bigint not null default 0 check(monthly_salary >= 0),
 required_amount bigint not null default 0 check(required_amount >= 0),
 description text,
 status text not null default 'active' check(status in ('active','inactive')),
 created_at timestamptz not null default now()
);
create table if not exists public.transactions (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 type text not null check(type in ('income','expense')),
 title text not null,
 category text not null,
 amount bigint not null check(amount > 0),
 transaction_date date not null default current_date,
 note text,
 created_at timestamptz not null default now()
);
create table if not exists public.capital_records (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 type text not null check(type in ('investment','withdrawal')),
 amount bigint not null check(amount > 0),
 record_date date not null default current_date,
 description text,
 created_at timestamptz not null default now()
);
create table if not exists public.profit_distributions (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 month date not null,
 net_profit bigint not null,
 allocation_percent numeric(5,2) not null check(allocation_percent between 0 and 100),
 budget_amount bigint not null check(budget_amount >= 0),
 total_requested bigint not null check(total_requested >= 0),
 total_allocated bigint not null check(total_allocated >= 0 and total_allocated <= budget_amount),
 status text not null default 'approved' check(status in ('approved','partially_paid','paid')),
 created_at timestamptz not null default now(),
 unique(business_id, month)
);
create table if not exists public.distribution_items (
 id uuid primary key default gen_random_uuid(),
 distribution_id uuid not null references public.profit_distributions(id) on delete cascade,
 business_id uuid not null references public.businesses(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 employee_id uuid references public.employees(id) on delete set null,
 employee_name text not null,
 requested_amount bigint not null check(requested_amount >= 0),
 allocated_amount bigint not null check(allocated_amount >= 0),
 paid_amount bigint not null default 0 check(paid_amount >= 0 and paid_amount <= allocated_amount),
 paid_at timestamptz,
 created_at timestamptz not null default now()
);

create index if not exists employees_business_idx on public.employees(business_id);
create index if not exists transactions_business_date_idx on public.transactions(business_id,transaction_date);
create index if not exists capital_business_date_idx on public.capital_records(business_id,record_date);
create index if not exists distributions_business_month_idx on public.profit_distributions(business_id,month);

alter table public.businesses enable row level security;
alter table public.employees enable row level security;
alter table public.transactions enable row level security;
alter table public.capital_records enable row level security;
alter table public.profit_distributions enable row level security;
alter table public.distribution_items enable row level security;

-- Owner-only policies. No employee-facing access is granted by this schema.
drop policy if exists "owner manages own businesses" on public.businesses;
create policy "owner manages own businesses" on public.businesses for all to authenticated
 using (owner_id = auth.uid()) with check (owner_id = auth.uid());

do $$
declare t text;
begin
 foreach t in array array['employees','transactions','capital_records','profit_distributions','distribution_items'] loop
  execute format('drop policy if exists "owner manages %s" on public.%I',t,t);
  execute format('create policy "owner manages %s" on public.%I for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid())',t,t);
 end loop;
end $$;

-- Note: The browser app uses the anon/public key only. Never place service_role keys in frontend code.
-- For production, add server-side RPCs for atomic approval/payment operations and audit logging.
