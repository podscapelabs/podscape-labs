-- REVIEW ONLY. Run together with approved reward retirement, not on the shared preview database.
-- Do not award EXP or infer a historical hold from a mutable population field during installation.
-- Run in a transaction, with keeper/award writes quiesced; test on isolated DB first.
create table public.mastery_population_holds (
 user_id uuid not null references auth.users(id) on delete cascade,
 family_key text not null check(family_key in ('species_population','collection_population')),
 subject_id text not null,
 threshold bigint not null check(threshold in (10,25,50,100,500,1000)),
 since_at timestamptz not null,
 primary key(user_id,family_key,subject_id,threshold)
);
alter table public.mastery_population_holds enable row level security;
revoke all on public.mastery_population_holds from public,anon,authenticated;
grant select,insert,update,delete on public.mastery_population_holds to service_role;

-- Protect the original creation date and serialize population transitions per keeper.
create function public.guard_mastery_colony() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' then
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(old.user_id::text||':dynamic-achievements',0));
  return old;
 end if;
 if tg_op='UPDATE' then
  if new.user_id is distinct from old.user_id or new.species_id is distinct from old.species_id then
   raise exception 'Colony owner and species cannot be changed';
  end if;
  new.created_at:=old.created_at;
 else
  new.created_at:=clock_timestamp();
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text||':dynamic-achievements',0));
 return new;
end; $$;
revoke all on function public.guard_mastery_colony() from public,anon,authenticated;
create trigger mastery_colony_guard before insert or update or delete on public.keeper_enclosures
for each row execute function public.guard_mastery_colony();

create function public.refresh_mastery_population_holds(p_user_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text||':dynamic-achievements',0));
 -- The timer is specific to each threshold; higher counts never reset lower holds.
 with active as (
  select species_id,quantity from public.keeper_enclosures where user_id=p_user_id and not is_archived
   and quantity>0 and status not in ('planning','no-longer-kept')
 ), totals as (
  select 'species_population'::text family_key,species_id subject_id,sum(quantity)::bigint population from active group by species_id
  union all select 'collection_population','account',coalesce(sum(quantity),0)::bigint from active
 ), qualifying as (
  select t.family_key,t.subject_id,v.threshold from totals t
  cross join lateral unnest(case when t.family_key='species_population' then array[10,25,50,100]::bigint[] else array[100,500,1000]::bigint[] end) v(threshold)
  where t.population>=v.threshold
 ), removed as (
  delete from public.mastery_population_holds h where h.user_id=p_user_id
   and not exists(select 1 from qualifying q where (q.family_key,q.subject_id,q.threshold)=(h.family_key,h.subject_id,h.threshold)) returning 1
 )
 insert into public.mastery_population_holds(user_id,family_key,subject_id,threshold,since_at)
 select p_user_id,family_key,subject_id,threshold,clock_timestamp() from qualifying on conflict do nothing;
end; $$;
revoke all on function public.refresh_mastery_population_holds(uuid) from public,anon,authenticated;
grant execute on function public.refresh_mastery_population_holds(uuid) to service_role;

create function public.track_mastery_population() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' then perform public.refresh_mastery_population_holds(old.user_id);
 elsif tg_op='INSERT' then perform public.refresh_mastery_population_holds(new.user_id);
 elsif (new.quantity,new.status,new.is_archived) is distinct from (old.quantity,old.status,old.is_archived) then
  perform public.refresh_mastery_population_holds(new.user_id);
 end if;
 return null;
end; $$;
revoke all on function public.track_mastery_population() from public,anon,authenticated;
create trigger mastery_population_transition after insert or update or delete on public.keeper_enclosures
for each row execute function public.track_mastery_population();

-- Existing activity dates were editable and cannot be retroactively certified. Keep historical
-- event data and earned unlocks; only newly submitted activity receives trusted evidence.
alter table public.keeper_events add column mastery_recorded_at timestamptz,
 add column mastery_eligible boolean not null default false;
create function public.guard_mastery_activity() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' then
  new.mastery_recorded_at:=old.mastery_recorded_at;
  new.mastery_eligible:=old.mastery_eligible;
  if (new.kind,new.enclosure_id,new.user_id,new.created_at,new.note) is distinct from (old.kind,old.enclosure_id,old.user_id,old.created_at,old.note) then new.mastery_eligible:=false; end if;
  return new;
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text||':dynamic-achievements',0));
 new.mastery_recorded_at:=clock_timestamp();
 new.mastery_eligible:=exists(
  select 1 from public.keeper_enclosures b where b.id=new.enclosure_id and b.user_id=new.user_id
   and not b.is_archived and b.quantity>0 and b.status not in ('planning','no-longer-kept')
   and (new.created_at at time zone 'UTC')::date between (b.created_at at time zone 'UTC')::date and (new.mastery_recorded_at at time zone 'UTC')::date
   and (new.kind in ('feeding','maintenance') or (new.kind='breeding'
    and new.mastery_recorded_at>=b.created_at+interval '7 days'
    and new.created_at>=b.created_at+interval '7 days'
    and new.note not ilike 'Breeding status:%'))
 );
 return new;
end; $$;
revoke all on function public.guard_mastery_activity() from public,anon,authenticated;
create trigger mastery_activity_guard before insert or update on public.keeper_events
for each row execute function public.guard_mastery_activity();

create function public.read_mastery_verified_progress(p_user_id uuid)
returns table(family_key text,subject_id text,observed bigint)
language sql stable security invoker set search_path='' as $$
 with holds as (
  select h.family_key,h.subject_id,h.threshold,
   least(7,greatest(0,floor(extract(epoch from (now()-h.since_at))/86400)))::bigint days
  from public.mastery_population_holds h where h.user_id=p_user_id
 ), activity as (
  select e.kind,b.species_id,(e.mastery_recorded_at at time zone 'UTC')::date day
  from public.keeper_events e join public.keeper_enclosures b on b.id=e.enclosure_id and b.user_id=e.user_id
  where e.user_id=p_user_id and e.mastery_eligible and e.mastery_recorded_at<=now()
 )
 select h.family_key||'_hold:'||h.threshold,h.subject_id,h.days from holds h
 union all select h.family_key,h.subject_id,max(h.threshold) from holds h where h.days=7 group by h.family_key,h.subject_id
 union all select 'care_days','account',count(distinct a.day) from activity a where a.kind in ('feeding','maintenance')
 union all select 'species_breeding',a.species_id,count(distinct a.day) from activity a where a.kind='breeding' group by a.species_id;
$$;
revoke all on function public.read_mastery_verified_progress(uuid) from public,anon,authenticated;
grant execute on function public.read_mastery_verified_progress(uuid) to service_role;

-- Seed existing populations as of cutover; no historic hold is fabricated, and no awards occur here.
do $$ declare member_id uuid; begin
 for member_id in select distinct user_id from public.keeper_enclosures loop
  perform public.refresh_mastery_population_holds(member_id);
 end loop;
end $$;

-- The existing dynamic award procedure is an idempotent server-only ledger writer.
-- Replace its input at the central gate, not just the UI/queue. Preserve the existing eligibility,
-- unlock unique key and EXP ledger transaction. This must be applied after the final allowlist.
alter function public.award_dynamic_achievement_milestones(uuid,text,text,bigint) rename to award_dynamic_achievement_milestones_unchecked;
revoke all on function public.award_dynamic_achievement_milestones_unchecked(uuid,text,text,bigint) from public,anon,authenticated,service_role;
create function public.award_dynamic_achievement_milestones(p_user_id uuid,p_family_key text,p_subject_id text,p_observed_value bigint)
returns table(unlocked_count integer,awarded_exp bigint)
language plpgsql security definer set search_path='' as $$
declare observed_value bigint:=p_observed_value;
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text||':dynamic-achievements',0));
 if p_family_key in ('species_population','collection_population','care_days','species_breeding') then
  select coalesce(max(v.observed),0) into observed_value from public.read_mastery_verified_progress(p_user_id) v
   where v.family_key=p_family_key and v.subject_id=p_subject_id;
 elsif p_family_key='species_longevity' then
  select coalesce(max((now() at time zone 'UTC')::date-(b.created_at at time zone 'UTC')::date),0) into observed_value
  from public.keeper_enclosures b where b.user_id=p_user_id and b.species_id=p_subject_id and not b.is_archived
  and b.quantity>0 and b.status not in ('planning','no-longer-kept') and b.created_at<=now();
 end if;
 return query select * from public.award_dynamic_achievement_milestones_unchecked(p_user_id,p_family_key,p_subject_id,observed_value);
end; $$;
revoke all on function public.award_dynamic_achievement_milestones(uuid,text,text,bigint) from public,anon,authenticated;
grant execute on function public.award_dynamic_achievement_milestones(uuid,text,text,bigint) to service_role;
-- Due accounts must be reevaluated even without edits. Call once before the daily queue worker.
create function public.enqueue_due_mastery_accounts() returns bigint
language sql security invoker set search_path='' as $$
 with due as (
  select distinct h.user_id from public.mastery_population_holds h
  join public.dynamic_achievement_definitions d on d.family_key=h.family_key and d.subject_id=h.subject_id and d.threshold=h.threshold and d.enabled
  where h.since_at<=now()-interval '7 days' and not exists(select 1 from public.dynamic_achievement_unlocks u where u.user_id=h.user_id and u.achievement_key=d.achievement_key)
  union
  select distinct b.user_id from public.keeper_enclosures b join public.dynamic_achievement_definitions d on d.family_key='species_longevity' and d.subject_id=b.species_id and d.enabled
  where not b.is_archived and b.quantity>0 and b.status not in ('planning','no-longer-kept') and b.created_at<=now()
   and (now() at time zone 'UTC')::date-(b.created_at at time zone 'UTC')::date>=d.threshold
   and not exists(select 1 from public.dynamic_achievement_unlocks u where u.user_id=b.user_id and u.achievement_key=d.achievement_key)
 ), queued as (
  insert into public.dynamic_achievement_queue(user_id) select user_id from due on conflict do nothing returning 1
 ) select count(*) from queued;
$$;
revoke all on function public.enqueue_due_mastery_accounts() from public,anon,authenticated;
grant execute on function public.enqueue_due_mastery_accounts() to service_role;
-- Avoid queue-row / keeper advisory lock inversion; retry on next worker tick.
create or replace function public.process_dynamic_achievement_queue_item()
returns uuid language plpgsql security invoker set search_path='' as $$
declare member_id uuid;
begin
 select q.user_id into member_id from public.dynamic_achievement_queue q
 where q.available_at<=now() order by q.requested_at,q.user_id limit 1 for update skip locked;
 if member_id is null then return null; end if;
 if not pg_catalog.pg_try_advisory_xact_lock(pg_catalog.hashtextextended(member_id::text||':dynamic-achievements',0)) then return null; end if;
 begin
  perform public.reconcile_dynamic_colony_metrics(member_id);
  perform public.reconcile_dynamic_activity_metrics(member_id);
  delete from public.dynamic_achievement_queue where user_id=member_id;
 exception when others then
  update public.dynamic_achievement_queue set attempts=attempts+1,
   available_at=now()+make_interval(secs=>least(3600,30*power(2,least(attempts,7)))::integer)
  where user_id=member_id;
  raise warning 'Achievement reconciliation failed: %',sqlstate;
 end;
 return member_id;
end; $$;
