create or replace function public.reconcile_dynamic_activity_metrics(p_user_id uuid)
returns void language plpgsql security invoker set search_path='' as $$
declare m record;
begin
 if p_user_id is null then raise exception 'Missing member'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text||':dynamic-achievements',0));
 for m in
 with activity as (
 select e.kind, b.species_id,(e.created_at at time zone 'UTC')::date as activity_day
 from public.keeper_events e join public.keeper_enclosures b on b.id=e.enclosure_id and b.user_id=e.user_id
 where e.user_id=p_user_id and e.created_at<=now()
 )
 select 'care_days'::text as family_key,'account'::text as subject_id,count(distinct activity_day) as observed
 from activity where kind in ('feeding','maintenance')
 union all
 select 'species_breeding',species_id,count(distinct activity_day) from activity where kind='breeding' group by species_id
 loop
 if m.observed<=0 or not exists(select 1 from public.dynamic_achievement_definitions d
 where d.family_key=m.family_key and d.subject_id=m.subject_id and d.enabled) then continue; end if;
 insert into public.dynamic_achievement_eligibility(user_id,family_key,subject_id)
 values(p_user_id,m.family_key,m.subject_id) on conflict do nothing;
 perform public.award_dynamic_achievement_milestones(p_user_id,m.family_key,m.subject_id,m.observed);
 end loop;
end;
$$;
revoke all on function public.reconcile_dynamic_activity_metrics(uuid) from public,anon,authenticated;
grant execute on function public.reconcile_dynamic_activity_metrics(uuid) to service_role;
