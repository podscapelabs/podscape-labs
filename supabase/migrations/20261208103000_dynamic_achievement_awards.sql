-- Only a trusted server metric evaluator may call this function.
-- Definitions remain disabled until the evaluator and reward economy are verified.
create or replace function public.award_dynamic_achievement_milestones(
 p_user_id uuid, p_family_key text, p_subject_id text, p_observed_value bigint
) returns table(unlocked_count integer, awarded_exp bigint)
language plpgsql security invoker set search_path='' as $$
declare d record; n integer:=0; points bigint:=0;
begin
 if p_user_id is null or p_observed_value is null or p_observed_value<0 then
  raise exception 'Invalid achievement observation';
 end if;
 if not exists(select 1 from public.dynamic_achievement_eligibility e
   where e.user_id=p_user_id and e.family_key=p_family_key and e.subject_id=p_subject_id) then
  return query select 0,0::bigint; return;
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text||':dynamic-achievements',0));
 for d in select a.* from public.dynamic_achievement_definitions a
  where a.enabled and a.family_key=p_family_key and a.subject_id=p_subject_id
    and a.threshold<=p_observed_value order by a.threshold
 loop
  insert into public.dynamic_achievement_unlocks(user_id,achievement_key,exp_awarded,definition_version)
   values(p_user_id,d.achievement_key,d.exp,d.version) on conflict do nothing;
  if not found then continue; end if;
  -- A conflicting ledger entry without an unlock is an integrity error, not a second award.
  insert into public.member_progress_events(user_id,event_key,source,exp_delta)
   values(p_user_id,'achievement:'||d.achievement_key,'dynamic-achievement',d.exp);
  n:=n+1; points:=points+d.exp;
 end loop;
 if points>0 then
  insert into public.member_progress(user_id,total_exp) values(p_user_id,points)
   on conflict(user_id) do update set total_exp=public.member_progress.total_exp+excluded.total_exp,updated_at=now();
 end if;
 return query select n,points;
end;
$$;
revoke all on function public.award_dynamic_achievement_milestones(uuid,text,text,bigint) from public,anon,authenticated;
grant execute on function public.award_dynamic_achievement_milestones(uuid,text,text,bigint) to service_role;
