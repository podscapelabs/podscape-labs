create or replace function public.reconcile_dynamic_colony_metrics(p_user_id uuid)
returns void language plpgsql security invoker set search_path='' as $$
declare m record;
begin
 if p_user_id is null then raise exception 'Missing member'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text||':dynamic-achievements',0));
 for m in
 with active as (
  select species_id,quantity,acquired_on from public.keeper_enclosures
  where user_id=p_user_id and not is_archived and quantity>0
    and status not in ('planning','no-longer-kept')
 ), grouped as (
  select species_id,sum(quantity)::bigint as population,
    max(current_date-acquired_on) filter(where acquired_on<=current_date)::bigint as age_days
  from active group by species_id
 )
 select 'collection_population'::text as family_key,'account'::text as subject_id,
  coalesce(sum(population),0)::bigint as observed from grouped
 union all select 'active_colony_count','account',count(*) from active
 union all select 'active_species_diversity','account',count(*) from grouped
 union all select 'species_population',species_id,population from grouped
 union all select 'species_longevity',species_id,age_days from grouped where age_days is not null
 loop
  if m.observed<=0 or not exists(select 1 from public.dynamic_achievement_definitions d
   where d.family_key=m.family_key and d.subject_id=m.subject_id and d.enabled) then continue; end if;
  insert into public.dynamic_achievement_eligibility(user_id,family_key,subject_id)
   values(p_user_id,m.family_key,m.subject_id) on conflict do nothing;
  perform public.award_dynamic_achievement_milestones(p_user_id,m.family_key,m.subject_id,m.observed);
 end loop;
end;
$$;
revoke all on function public.reconcile_dynamic_colony_metrics(uuid) from public,anon,authenticated;
grant execute on function public.reconcile_dynamic_colony_metrics(uuid) to service_role;
