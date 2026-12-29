-- REVIEW ONLY: do not execute before owner approval and isolated database testing.
-- Align live read and reward calculations with the preview, without modifying colony history or awarding EXP during migration.

create or replace function public.read_achievement_progress(p_user_id uuid)
returns table(family_key text,subject_id text,observed bigint)
language sql stable security invoker set search_path='' as $$
 with active as (
 select species_id,quantity,created_at from public.keeper_enclosures
 where user_id=p_user_id and not is_archived and quantity>0 and status not in ('planning','no-longer-kept')
 ), grouped as (
 select species_id,sum(quantity)::bigint population,max((now() at time zone 'UTC')::date-(created_at at time zone 'UTC')::date) filter(where created_at<=now())::bigint age_days from active group by species_id
 ), activity as (
 select e.kind,b.species_id,(e.created_at at time zone 'UTC')::date activity_day
 from public.keeper_events e join public.keeper_enclosures b on b.id=e.enclosure_id and b.user_id=e.user_id
 where e.user_id=p_user_id and e.created_at<=now()
 )
 select 'collection_population','account',coalesce(sum(population),0)::bigint from grouped
 union all select 'active_colony_count','account',count(*) from active
 union all select 'active_species_diversity','account',count(*) from grouped
 union all select 'species_population',species_id,population from grouped
 union all select 'species_longevity',species_id,age_days from grouped where age_days is not null
 union all select 'care_days','account',count(distinct activity_day) from activity where kind in ('feeding','maintenance')
 union all select 'species_breeding',species_id,count(distinct activity_day) from activity where kind='breeding' group by species_id;
$$;
revoke all on function public.read_achievement_progress(uuid) from public,anon,authenticated;
grant execute on function public.read_achievement_progress(uuid) to service_role;

create or replace function public.reconcile_dynamic_colony_metrics(p_user_id uuid)
returns void language plpgsql security invoker set search_path='' as $$
declare m record;
begin
 if p_user_id is null then raise exception 'Missing member'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text||':dynamic-achievements',0));
 for m in
 with active as (
  select species_id,quantity,created_at from public.keeper_enclosures
  where user_id=p_user_id and not is_archived and quantity>0
    and status not in ('planning','no-longer-kept')
 ), grouped as (
  select species_id,sum(quantity)::bigint as population,
    max((now() at time zone 'UTC')::date-(created_at at time zone 'UTC')::date) filter(where created_at<=now())::bigint as age_days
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
