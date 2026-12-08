-- Preview cumulative positive-only adjustments; no balance changes.
create or replace function public.preview_achievement_reward_credits()
returns table(user_id uuid, achievement_key text, original_exp integer, target_exp integer, credit_exp integer)
language sql security definer set search_path='' as $$
 select a.user_id,a.achievement_key,e.exp_delta,r.exp,(r.exp-e.exp_delta-c.credited)::integer
 from public.member_achievements a
 join public.member_progress_events e on e.user_id=a.user_id and e.event_key='achievement:'||a.achievement_key
 join public.achievement_reward_rules r on r.achievement_key=a.achievement_key
 cross join lateral (
 select coalesce(sum(x.exp_delta),0) as credited from public.member_progress_events x
 where x.user_id=a.user_id and x.source='achievement-rebalance'
 and left(x.event_key,length('achievement-rebalance:'||a.achievement_key||':'))='achievement-rebalance:'||a.achievement_key||':'
 ) c
 where r.exp>e.exp_delta+c.credited
 and a.achievement_key not like 'ranking_%'
 and a.achievement_key not in ('field_observer','ledger_five_species');
$$;
revoke all on function public.preview_achievement_reward_credits() from public,anon,authenticated;
grant execute on function public.preview_achievement_reward_credits() to service_role;
