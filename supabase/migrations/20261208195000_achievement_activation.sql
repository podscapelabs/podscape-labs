-- Explicit allowlist; market estimate rewards remain staged.
create function public.activate_supported_achievement_families()
returns bigint language plpgsql security invoker set search_path='' as $$
declare changed bigint;
begin
 update public.dynamic_achievement_definitions set enabled=true
 where not enabled and version=1 and family_key in ('collection_population','species_population','species_longevity','species_breeding','care_days','active_colony_count','active_species_diversity') and evidence in ('keeper-reported','server-verified');
 get diagnostics changed=row_count;
 if changed>0 then
 insert into public.dynamic_achievement_queue(user_id)
 select distinct user_id from public.keeper_enclosures
 union select distinct user_id from public.keeper_events
 on conflict(user_id) do nothing;
 end if;
 return changed;
end; $$;
revoke all on function public.activate_supported_achievement_families() from public,anon,authenticated;
grant execute on function public.activate_supported_achievement_families() to service_role;
