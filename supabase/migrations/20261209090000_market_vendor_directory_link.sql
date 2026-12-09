alter table public.market_sources add column if not exists vendor_profile_id uuid references public.vendor_profiles(id) on delete set null;
create index if not exists market_sources_vendor_profile_idx on public.market_sources(vendor_profile_id);
