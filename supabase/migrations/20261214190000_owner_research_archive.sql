create table if not exists public.owner_research_archive (
 id uuid primary key default gen_random_uuid(),
 species_id text not null,
 kind text not null check (kind in ('care','combined','market')),
 raw_input text not null check (octet_length(raw_input) between 1 and 2000000),
 created_at timestamptz not null default now()
);
alter table public.owner_research_archive enable row level security;
revoke all on public.owner_research_archive from public, anon, authenticated;
grant select, insert on public.owner_research_archive to service_role;
create index if not exists owner_research_archive_species_created_idx on public.owner_research_archive(species_id, created_at desc);

revoke update, delete, truncate, references, trigger on public.owner_research_archive from service_role;
