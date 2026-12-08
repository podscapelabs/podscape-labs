-- Registry integration for extended, puzzle and trade rewards. Existing eligibility is unchanged.

-- Extra achievements are derived ONLY from verified PodScape records, never client-submitted points.
-- All reward grants are immutable, uniquely keyed progress events, and idempotent.
create or replace function public.reconcile_member_extended_achievements(p_user_id uuid)
returns integer language plpgsql security definer set search_path=''
as $$
declare
 v_collection bigint; v_enclosures bigint; v_care bigint; v_care_days bigint;
 v_games bigint; v_puzzles bigint; v_play_days bigint; v_burrow bigint;
 v_lifetime_exp bigint;
 v_rule record; v_awarded integer:=0;
begin
 if p_user_id is null then raise exception 'Missing member'; end if;
 perform 1 from auth.users where id=p_user_id for update;
 if not found then raise exception 'Unknown member'; end if;
 select coalesce((select total_exp from public.member_progress where user_id=p_user_id),0)
  into v_lifetime_exp;
 select count(*) into v_collection from public.member_species_collection where user_id=p_user_id;
 select count(*) into v_enclosures from public.keeper_enclosures where user_id=p_user_id;
 select count(*),count(distinct (created_at at time zone 'UTC')::date)
  into v_care,v_care_days from public.keeper_events
  where user_id=p_user_id and kind in ('feeding','maintenance','breeding','observation');
 select count(*),count(distinct game_key),count(distinct (completed_at at time zone 'UTC')::date),
  count(*) filter (where game_key='word-burrow')
  into v_puzzles,v_games,v_play_days,v_burrow
  from public.member_puzzle_completions where user_id=p_user_id;

 for v_rule in
  select * from (values
    ('level_ten',50,v_lifetime_exp>=8100),
    ('level_twenty_five',150,v_lifetime_exp>=57600),
    ('level_fifty',300,v_lifetime_exp>=240100),
    ('collection_twenty_five_species',175, v_collection>=25),
    ('keeper_first_enclosure',15, v_enclosures>=1),
    ('keeper_five_enclosures',60, v_enclosures>=5),
    ('keeper_first_care',15, v_care>=1),
    ('care_journal',35, v_care>=5 and v_care_days>=3),
    ('care_seven_days',80, v_care_days>=7),
    ('puzzle_three_games',35, v_games>=3),
    ('puzzle_twenty_four',110, v_puzzles>=24),
    ('secret_arcade_variety',45, v_games>=4),
    ('secret_burrow_streak',40, v_play_days>=3),
    ('secret_burrow_explorer',40, v_burrow>=3)
  ) as rule(achievement_key,exp_amount,eligible)
 loop
  if not v_rule.eligible then continue; end if;
  insert into public.member_achievements(user_id,achievement_key)
   values(p_user_id,v_rule.achievement_key) on conflict do nothing;
  if not found then continue; end if;
  insert into public.member_progress_events(user_id,event_key,source,exp_delta,coin_delta)
   values(p_user_id,'achievement:'||v_rule.achievement_key,'achievement',coalesce((select exp from public.achievement_reward_rules where achievement_key=v_rule.achievement_key),v_rule.exp_amount),0)
   on conflict do nothing;
  if found then
   insert into public.member_progress(user_id,total_exp,pod_coins)
    values(p_user_id,coalesce((select exp from public.achievement_reward_rules where achievement_key=v_rule.achievement_key),v_rule.exp_amount),0)
    on conflict(user_id) do update
     set total_exp=public.member_progress.total_exp+excluded.total_exp,
         updated_at=now();
   v_awarded:=v_awarded+1;
  end if;
 end loop;
 return v_awarded;
end;
$$;
revoke all on function public.reconcile_member_extended_achievements(uuid) from public,anon,authenticated;
grant execute on function public.reconcile_member_extended_achievements(uuid) to service_role;

-- Each insertion into an authoritative keeper / puzzle / collection table can unlock awards.
create or replace function public.record_extended_achievement_from_insert()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 perform public.reconcile_member_extended_achievements(new.user_id);
 return new;
end;
$$;
revoke all on function public.record_extended_achievement_from_insert() from public,anon,authenticated;

drop trigger if exists keeper_enclosure_achievements on public.keeper_enclosures;
create trigger keeper_enclosure_achievements after insert on public.keeper_enclosures
 for each row execute function public.record_extended_achievement_from_insert();
drop trigger if exists keeper_event_achievements on public.keeper_events;
create trigger keeper_event_achievements after insert on public.keeper_events
 for each row execute function public.record_extended_achievement_from_insert();
drop trigger if exists member_collection_extended_achievements on public.member_species_collection;
create trigger member_collection_extended_achievements after insert on public.member_species_collection
 for each row execute function public.record_extended_achievement_from_insert();
drop trigger if exists member_puzzle_extended_achievements on public.member_puzzle_completions;
create trigger member_puzzle_extended_achievements after insert on public.member_puzzle_completions
 for each row execute function public.record_extended_achievement_from_insert();

-- Every EXP change can reach a new keeper level. Guard recursion when a milestone awards EXP.
create or replace function public.record_level_achievement_from_progress()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_rule record;
begin
 if pg_trigger_depth()>1 then return new; end if;
 if tg_op='UPDATE' then
  if new.total_exp<=old.total_exp then return new; end if;
 end if;
 for v_rule in select * from (values
   ('level_ten',8100,50),
   ('level_twenty_five',57600,150),
   ('level_fifty',240100,300)
 ) as rules(achievement_key,min_exp,exp_amount)
 loop
  if new.total_exp<v_rule.min_exp then continue; end if;
  insert into public.member_achievements(user_id,achievement_key)
   values(new.user_id,v_rule.achievement_key) on conflict do nothing;
  if not found then continue; end if;
  insert into public.member_progress_events(user_id,event_key,source,exp_delta,coin_delta)
   values(new.user_id,'achievement:'||v_rule.achievement_key,'achievement',coalesce((select exp from public.achievement_reward_rules where achievement_key=v_rule.achievement_key),v_rule.exp_amount),0)
   on conflict do nothing;
  if found then
   update public.member_progress set total_exp=total_exp+coalesce((select exp from public.achievement_reward_rules where achievement_key=v_rule.achievement_key),v_rule.exp_amount),updated_at=now()
    where user_id=new.user_id;
  end if;
 end loop;
 return new;
end;
$$;
revoke all on function public.record_level_achievement_from_progress() from public,anon,authenticated;
drop trigger if exists member_progress_level_achievements on public.member_progress;
create trigger member_progress_level_achievements
 after insert or update of total_exp on public.member_progress
 for each row execute function public.record_level_achievement_from_progress();

comment on function public.reconcile_member_extended_achievements(uuid) is
 'Reconciles one-time achievements from keeper enclosures, care, collected species and verified puzzle completions; idempotent EXP events; callable only by service role.';


-- Extend existing one-time, transactional Fun Zone awards with 12-picture-puzzle launch milestones.
-- The achievement event's unique key prevents duplicate EXP on replay.
-- Extend existing transactional, one-time Fun Zone award routine.
-- Existing per-puzzle uniqueness and achievement event keys prevent repeat EXP.
create or replace function public.record_member_puzzle_completion(
 p_user_id uuid,p_game_key text,p_puzzle_id text,p_previous_puzzle_id text
)
returns table(achievement_key text,exp_awarded integer)
language plpgsql security definer set search_path to ''
as $function$
declare
 inserted_count bigint := 0;
 puzzle_count integer;
 legacy_count integer;
 game_count integer;
 picture_count integer;
 jigsaw_count integer;
 sliding_count integer;
 jigsaw_easy_count integer;
 jigsaw_medium_count integer;
 jigsaw_hard_count integer;
 sliding_easy_count integer;
 sliding_medium_count integer;
 sliding_hard_count integer;
 reward record;
 inserted_key text;
 event_id bigint;
begin
 if p_user_id is null or p_game_key is null or p_puzzle_id is null
    or length(p_game_key)>60 or length(p_puzzle_id)>80 then
  raise exception 'Invalid puzzle completion';
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text || ':' || p_game_key,0));
 if p_previous_puzzle_id is not null and not exists (
  select 1 from public.member_puzzle_completions
  where user_id=p_user_id and game_key=p_game_key and puzzle_id=p_previous_puzzle_id
 ) then raise exception 'Previous puzzle must be completed first'; end if;

 insert into public.member_puzzle_completions(user_id,game_key,puzzle_id)
 values(p_user_id,p_game_key,p_puzzle_id)
 on conflict do nothing;
 get diagnostics inserted_count = row_count;
 if inserted_count=0 then return; end if;

 select count(*),
        count(*) filter (where game_key <> 'picture-puzzles'),
        count(distinct game_key) filter (where game_key <> 'picture-puzzles')
 into puzzle_count,legacy_count,game_count
 from public.member_puzzle_completions where user_id=p_user_id;

 select count(*),
        count(*) filter (where p.puzzle_type='jigsaw'),
        count(*) filter (where p.puzzle_type='sliding'),
        count(*) filter (where p.puzzle_type='jigsaw' and p.difficulty='easy'),
        count(*) filter (where p.puzzle_type='jigsaw' and p.difficulty='medium'),
        count(*) filter (where p.puzzle_type='jigsaw' and p.difficulty='hard'),
        count(*) filter (where p.puzzle_type='sliding' and p.difficulty='easy'),
        count(*) filter (where p.puzzle_type='sliding' and p.difficulty='medium'),
        count(*) filter (where p.puzzle_type='sliding' and p.difficulty='hard')
 into picture_count,jigsaw_count,sliding_count,jigsaw_easy_count,jigsaw_medium_count,jigsaw_hard_count,sliding_easy_count,sliding_medium_count,sliding_hard_count
 from public.member_puzzle_completions c
 join public.picture_puzzles p on c.game_key='picture-puzzles' and c.puzzle_id=p.id::text
 where c.user_id=p_user_id;

 for reward in
  select v.key,v.points from (values
   ('puzzle_pathfinder'::text,10,1),
   ('puzzle_five'::text,30,5),
   ('puzzle_sixteen'::text,80,16),
   ('puzzle_all_thirty_two'::text,200,32)
  ) as v(key,points,threshold)
  where case when v.key='puzzle_all_thirty_two' then legacy_count else puzzle_count end >= v.threshold
  union all select 'puzzle_all_eight_games',125 where game_count>=8
  union all select 'picture_first_jigsaw',20 where jigsaw_count>=1
  union all select 'picture_first_sliding',20 where sliding_count>=1
  union all select 'picture_five',45 where picture_count>=5
  union all select 'picture_jigsaw_easy_pair',25 where jigsaw_easy_count>=2
  union all select 'picture_jigsaw_medium_pair',40 where jigsaw_medium_count>=2
  union all select 'picture_jigsaw_hard_pair',65 where jigsaw_hard_count>=2
  union all select 'picture_sliding_easy_pair',25 where sliding_easy_count>=2
  union all select 'picture_sliding_medium_pair',40 where sliding_medium_count>=2
  union all select 'picture_sliding_hard_pair',65 where sliding_hard_count>=2
  union all select 'picture_all_six_jigsaw',90 where jigsaw_count>=6
  union all select 'picture_all_six_sliding',90 where sliding_count>=6
  union all select 'picture_all_twelve',150 where picture_count>=12
 loop
  inserted_key:=null;
  insert into public.member_achievements(user_id,achievement_key)
  values(p_user_id,reward.key)
  on conflict do nothing
  returning member_achievements.achievement_key into inserted_key;

  if inserted_key is not null then
   event_id:=null;
   insert into public.member_progress_events(user_id,event_key,source,exp_delta,coin_delta)
   values(p_user_id,'achievement:'||reward.key,'fun-zone',coalesce((select exp from public.achievement_reward_rules where achievement_reward_rules.achievement_key=reward.key),reward.points),0)
   on conflict (user_id,event_key) do nothing
   returning id into event_id;
   if event_id is not null then
    insert into public.member_progress(user_id,total_exp,pod_coins)
    values(p_user_id,coalesce((select exp from public.achievement_reward_rules where achievement_reward_rules.achievement_key=reward.key),reward.points),0)
    on conflict(user_id) do update set
     total_exp=public.member_progress.total_exp+excluded.total_exp,
     updated_at=now();
    achievement_key:=reward.key;
    exp_awarded:=coalesce((select exp from public.achievement_reward_rules where achievement_reward_rules.achievement_key=reward.key),reward.points);
    return next;
   end if;
  end if;
 end loop;
end;
$function$;
-- Only the service-role backend should invoke privileged completion recording.
revoke all on function public.record_member_puzzle_completion(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.record_member_puzzle_completion(uuid,text,text,text) to service_role;


-- Align achievement recording with the minute-clock order settlement.
-- Preserve legacy cycles, wallets, trade history, rewards and service-only access.
CREATE OR REPLACE FUNCTION public.record_member_exchange_trade(p_user_id uuid, p_trade_id text, p_symbol text, p_side text, p_shares integer, p_market_cycle bigint)
 RETURNS TABLE(achievement_key text, exp_awarded integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 inserted_count bigint;
 trade_count integer;
 company_count integer;
 sold_count integer;
 reward record;
 granted_key text;
 progress_event_id bigint;
begin
 if p_user_id is null or p_trade_id is null or length(p_trade_id) not between 12 and 150
    or p_symbol not in ('DUCK','MOO','PANDA','BLUE','TITAN','CLOWN')
    or p_side not in ('buy','sell')
    or p_shares is null or p_shares not between 1 and 1000000
    or p_market_cycle is null or not (
      abs(p_market_cycle-floor(extract(epoch from now())/300)::bigint)<=1
      or (
        extract(epoch from now())>=extract(epoch from timestamptz '2026-11-11 00:00:00+00')
        and abs(p_market_cycle-(1000000000+floor(extract(epoch from now())/60)::bigint))<=1
      )
    )
 then raise exception 'Invalid Pod Exchange trade milestone'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text||':exchange',0));
 insert into public.member_exchange_trades(user_id,trade_id,symbol,side,shares,market_cycle)
 values(p_user_id,p_trade_id,p_symbol,p_side,p_shares,p_market_cycle)
 on conflict do nothing;
 get diagnostics inserted_count=row_count;
 if inserted_count=0 then return; end if;

 select count(*),count(distinct symbol),count(*) filter (where side='sell')
 into trade_count,company_count,sold_count
 from public.member_exchange_trades where user_id=p_user_id;

 for reward in
  select v.key,v.points from (values
   ('exchange_first_trade'::text,15,trade_count>=1),
   ('exchange_first_sale',20,sold_count>=1),
   ('exchange_five_trades',30,trade_count>=5),
   ('exchange_three_companies',35,company_count>=3),
   ('exchange_fifteen_trades',60,trade_count>=15)
  ) as v(key,points,eligible) where v.eligible
 loop
  granted_key:=null;
  insert into public.member_achievements(user_id,achievement_key)
  values(p_user_id,reward.key) on conflict do nothing
  returning member_achievements.achievement_key into granted_key;
  if granted_key is null then continue; end if;
  progress_event_id:=null;
  insert into public.member_progress_events(user_id,event_key,source,exp_delta,coin_delta)
  values(p_user_id,'achievement:'||reward.key,'fun-zone',coalesce((select exp from public.achievement_reward_rules where achievement_reward_rules.achievement_key=reward.key),reward.points),0)
  on conflict (user_id,event_key) do nothing returning id into progress_event_id;
  if progress_event_id is not null then
   insert into public.member_progress(user_id,total_exp,pod_coins)
   values(p_user_id,coalesce((select exp from public.achievement_reward_rules where achievement_reward_rules.achievement_key=reward.key),reward.points),0)
   on conflict(user_id) do update set
    total_exp=public.member_progress.total_exp+excluded.total_exp,
    updated_at=now();
   achievement_key:=reward.key;exp_awarded:=coalesce((select exp from public.achievement_reward_rules where achievement_reward_rules.achievement_key=reward.key),reward.points);
   return next;
  end if;
 end loop;
end;
$function$;

revoke all on function public.record_member_exchange_trade(uuid,text,text,text,integer,bigint) from public,anon,authenticated;
grant execute on function public.record_member_exchange_trade(uuid,text,text,text,integer,bigint) to service_role;

