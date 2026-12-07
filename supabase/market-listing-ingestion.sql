create table public.market_listing_inbox (
 source_id uuid not null references public.market_sources(id), listing_url text not null, quantity integer not null check(quantity>0), title text not null, price numeric(14,4) not null check(price>0), available boolean not null, retail boolean not null, observed_at timestamptz not null, primary key(source_id,listing_url,quantity)
);
create table public.market_listing_matches (
 source_id uuid not null references public.market_sources(id), listing_url text not null, title text not null, species_id text not null references public.species_records(id), primary key(source_id,listing_url,title)
);
alter table public.market_listing_inbox enable row level security;
alter table public.market_listing_matches enable row level security;
revoke all on public.market_listing_inbox,public.market_listing_matches from public,anon,authenticated;
grant all on public.market_listing_inbox,public.market_listing_matches to service_role;
create function public.record_verified_market_listings(p_source uuid) returns void language sql security invoker set search_path='' as $$
 insert into public.market_observations(source_id,species_id,listing_url,price,quantity,observed_at,available,verified,retail)
 select i.source_id,m.species_id,i.listing_url,i.price,i.quantity,i.observed_at,i.available,true,i.retail
 from public.market_listing_inbox i join public.market_listing_matches m on m.source_id=i.source_id and m.listing_url=i.listing_url and m.title=i.title
 join public.market_sources s on s.id=i.source_id and s.approved
 where i.source_id=p_source and i.observed_at>now()-interval '30 days'
 on conflict(source_id,listing_url,quantity,observed_at) do nothing;
$$;
revoke all on function public.record_verified_market_listings(uuid) from public,anon,authenticated;
grant execute on function public.record_verified_market_listings(uuid) to service_role;
