create view public.market_unit_summary with (security_invoker=true) as
with latest as (
  select distinct on (s.vendor_key, s.country, s.currency, o.listing_url, o.quantity)
    s.vendor_key, s.country, s.currency, o.species_id, o.price, o.quantity,
    o.available, o.verified, o.retail
  from public.market_observations o
  join public.market_sources s on s.id = o.source_id
  where s.approved and o.observed_at between now() - interval '30 days' and now()
  order by s.vendor_key, s.country, s.currency, o.listing_url, o.quantity, o.observed_at desc, o.id
), sellers as (
  select species_id, country, currency, vendor_key, count(*) as listings,
    percentile_cont(0.5) within group (order by price / quantity) as unit_price
  from latest
  where available and verified and retail
  group by species_id, country, currency, vendor_key
)
select species_id, country, currency,
  percentile_cont(0.5) within group (order by unit_price) as unit_price,
  count(*)::integer as vendors, sum(listings)::integer as listings
from sellers
group by species_id, country, currency;

revoke all on public.market_unit_summary from public, anon, authenticated;
grant select on public.market_unit_summary to service_role;
