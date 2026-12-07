create view public.market_price_summary with (security_invoker=true) as
with latest as (
 select distinct on (s.vendor_key,s.country,s.currency,o.listing_url,o.quantity) s.vendor_key,s.country,s.currency,o.*
 from public.market_observations o join public.market_sources s on s.id=o.source_id
 where s.approved and o.observed_at between now()-interval '30 days' and now()
 order by s.vendor_key,s.country,s.currency,o.listing_url,o.quantity,o.observed_at desc,o.id
), valid as (select * from latest where available and verified and retail),
vendor as (select species_id,country,currency,quantity,vendor_key,avg(price) as seller_average,count(*) as listings,min(price) as low,max(price) as high,max(observed_at) as last_observed from valid group by species_id,country,currency,quantity,vendor_key)
select species_id,country,currency,quantity,round(avg(seller_average),2) as average,round((percentile_cont(0.5) within group(order by seller_average))::numeric,2) as median,min(low) as minimum,max(high) as maximum,sum(listings)::integer as listings,count(*)::integer as vendors,max(last_observed) as last_observed,case when sum(listings)>=10 and count(*)>=5 then 'high' when sum(listings)>=5 and count(*)>=3 then 'moderate' else 'low' end as confidence from vendor group by species_id,country,currency,quantity;
revoke all on public.market_price_summary from public,anon,authenticated;
grant select on public.market_price_summary to service_role;
