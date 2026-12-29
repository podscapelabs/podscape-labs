-- Read-only initial audit. Re-run under a reviewed cutover plan, with idempotent
-- correction handling and a fresh balance reconciliation; do not execute as a migration.
with events as (
select user_id,event_key,exp_delta,
case when event_key like 'achievement:%' then substring(event_key from 13) when event_key like 'achievement-rebalance:%' then regexp_replace(substring(event_key from 23),':[0-9]+$','') end as achievement_key
from public.member_progress_events
), classified as (
select e.*, case
when achievement_key is null then false
when achievement_key in ('breeding_first','ledger_fifty_species','keeper_first_care','care_seven_days') then false
when achievement_key='keeper_first_enclosure' then exists(select 1 from events z where z.user_id=e.user_id and z.achievement_key='milestone:active_colony_count:account:1')
when achievement_key='keeper_five_enclosures' then exists(select 1 from events z where z.user_id=e.user_id and z.achievement_key='milestone:active_colony_count:account:5')
when achievement_key ~ '^milestone:species_population:[^:]+:(10|25|50|100)$' or achievement_key ~ '^milestone:species_longevity:[^:]+:(90|365)$' or achievement_key ~ '^milestone:species_breeding:[^:]+:1$' or achievement_key in ('milestone:active_colony_count:account:1','milestone:active_colony_count:account:5','milestone:active_species_diversity:account:10','milestone:active_species_diversity:account:25','milestone:collection_population:account:100','milestone:care_days:account:30','milestone:care_days:account:90','milestone:active_colony_count:account:10','milestone:active_species_diversity:account:5','milestone:active_species_diversity:account:50','milestone:collection_population:account:500','milestone:collection_population:account:1000') then false
else true end as retired from events e)
select count(*) filter(where retired) retired_reward_events,count(distinct user_id) filter(where retired and exp_delta>0) affected_members,sum(exp_delta) filter(where retired) removed_exp,sum(exp_delta) filter(where not retired) retained_exp from classified;
