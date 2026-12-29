-- Remove only the retired game's ledger and its own credits.
drop function if exists public.award_exchange_market_achievement(uuid,text),
 public.execute_member_exchange_order(uuid,text,text,text,integer,bigint,numeric),
 public.initialize_member_exchange_portfolio(uuid,numeric,jsonb,jsonb),
 public.record_member_exchange_trade(uuid,text,text,text,integer,bigint),
 public.review_member_exchange_ranking_request(uuid,boolean,text);
drop table if exists public.member_exchange_orders,public.member_exchange_trades,
 public.member_exchange_portfolios,public.member_exchange_weekly_snapshots,
 public.member_exchange_ranking_reviews,public.member_exchange_ranking_preferences,
 public.psx_market_event_history,public.psx_market_price_history,public.psx_market_versions;
drop function if exists public.psx_guard_market_version_change(),public.psx_reject_published_history_mutation();

with removed as (
 delete from public.member_progress_events where event_key ~ '^achievement:exchange_'
 returning user_id,exp_delta,coin_delta
), credited as (
 select user_id,sum(exp_delta) as exp,sum(coin_delta) as coins from removed group by user_id
)
update public.member_progress p set total_exp=greatest(0,p.total_exp-c.exp),
 pod_coins=greatest(0,p.pod_coins-c.coins),updated_at=now()
from credited c where p.user_id=c.user_id;

delete from public.member_notifications where event_key ~ '^achievement_unlocked:exchange_' or href like '/fun-zone/pod-exchange%';
delete from public.member_achievements where achievement_key ~ '^exchange_';
delete from public.achievement_reward_rules where achievement_key ~ '^exchange_';
delete from public.universal_achievement_rarity where achievement_key ~ '^exchange_';
update public.member_achievement_showcase s set badge_keys=array(select k from unnest(s.badge_keys) k where k !~ '^exchange_'),updated_at=now()
where exists(select 1 from unnest(s.badge_keys) k where k ~ '^exchange_');
