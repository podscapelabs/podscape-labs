-- Staging schema proposal; apply through reviewed migration workflow.
create table public.market_sources (
 id uuid primary key default gen_random_uuid(), vendor_key text not null, name text not null, country text not null check(country ~ '^[A-Z]{2}$'), currency text not null check(currency ~ '^[A-Z]{3}$'), feed_url text not null, approved boolean not null default false, access_notes text not null default '', unique(vendor_key,country,feed_url)
);
create table public.market_observations (
 id uuid primary key default gen_random_uuid(), source_id uuid not null references public.market_sources(id), species_id text not null references public.species_records(id), listing_url text not null, price numeric(14,4) not null check(price>0), quantity integer not null check(quantity>0), observed_at timestamptz not null default now(), available boolean not null, verified boolean not null default false, retail boolean not null default true, unique(source_id,listing_url,quantity,observed_at)
);
create index market_observations_species_date on public.market_observations(species_id,observed_at desc);
alter table public.market_sources enable row level security;
alter table public.market_observations enable row level security;
revoke all on public.market_sources,public.market_observations from anon,authenticated;
grant all on public.market_sources,public.market_observations to service_role;

revoke all on public.market_sources,public.market_observations from public;