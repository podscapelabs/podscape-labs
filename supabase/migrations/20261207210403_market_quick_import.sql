create function public.import_reviewed_market_evidence(p_rows jsonb) returns void language plpgsql security invoker set search_path='' as $$
declare r jsonb; sid uuid;
begin
if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows)>1000 then raise exception 'Invalid batch'; end if;
for r in select value from jsonb_array_elements(p_rows) loop
insert into public.market_sources(vendor_key,name,country,currency,feed_url,access_notes,approved)
values(r->>'vendor_key',r->>'name',r->>'country',r->>'currency',r->>'feed_url','Owner-reviewed manual research; not permission for automated collection',true)
on conflict(vendor_key,country,feed_url) do nothing;
select id into sid from public.market_sources where vendor_key=r->>'vendor_key' and country=r->>'country' and feed_url=r->>'feed_url' and approved and currency=r->>'currency';
if sid is null then raise exception 'Source not approved'; end if;
insert into public.market_observations(source_id,species_id,listing_url,price,quantity,observed_at,available,verified,retail)
values(sid,r->>'species_id',r->>'listing_url',(r->>'price')::numeric,(r->>'quantity')::integer,(r->>'observed_at')::timestamptz,(r->>'available')::boolean,true,true)
on conflict(source_id,listing_url,quantity,observed_at) do nothing;
end loop;
end $$;
revoke all on function public.import_reviewed_market_evidence(jsonb) from public,anon,authenticated;
grant execute on function public.import_reviewed_market_evidence(jsonb) to service_role;
