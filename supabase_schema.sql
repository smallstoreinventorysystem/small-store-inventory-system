-- Run once in Supabase Dashboard > SQL Editor > New query.
-- No login: anyone with the public app URL can manage this shared sample inventory.

create table if not exists public.small_store_products (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    category text not null default 'General',
    quantity integer not null default 0 check (quantity >= 0),
    unit_cost numeric(12, 2) not null default 0 check (unit_cost >= 0),
    created_at timestamptz not null default now()
);

create table if not exists public.small_store_settings (
    setting_key text primary key,
    setting_value text not null
);

alter table public.small_store_products enable row level security;
alter table public.small_store_settings enable row level security;

drop policy if exists "Public can manage small store products" on public.small_store_products;
drop policy if exists "Public can manage small store settings" on public.small_store_settings;

create policy "Public can manage small store products" on public.small_store_products
for all to anon, authenticated using (true) with check (true);
create policy "Public can manage small store settings" on public.small_store_settings
for all to anon, authenticated using (true) with check (true);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.small_store_products to anon, authenticated;
grant select, insert, update, delete on public.small_store_settings to anon, authenticated;
