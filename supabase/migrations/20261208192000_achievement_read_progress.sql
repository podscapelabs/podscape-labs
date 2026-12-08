create function public.read_achievement_progress(p_user_id uuid)
returns table(family_key text,subject_id text,observed bigint)
language sql stable security invoker set search_path='' as $$
 with active as (
 select species_id,quantity,acquired_on from public.keeper_enclosures
 where user_id=p_user_id and not is_archived and quantity>0 and status not in ('planning','no-longer-kept')
 ), grouped as (
 select species_id,sum(quantity)::bigint population,max(current_date-acquired_on) filter(where acquired_on<=current_date)::bigint age_days from active group by species_id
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
