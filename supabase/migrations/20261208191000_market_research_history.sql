create table public.market_research_checks (
 id uuid primary key default gen_random_uuid(),
 source_id uuid not null references public.market_sources(id) on delete cascade,
 species_id text not null,
 outcome text not null check (outcome in ('offers_found','no_matching_stock','inaccessible','inconclusive')),
 checked_at timestamptz not null default now(),
 evidence_url text not null check (length(evidence_url) between 1 and 2048),
 notes text not null default '' check (length(notes)<=2000)
);
create index market_research_checks_lookup on public.market_research_checks(species_id,source_id,checked_at desc);
alter table public.market_research_checks enable row level security;
revoke all on public.market_research_checks from public,anon,authenticated;
grant select,insert on public.market_research_checks to service_role;
