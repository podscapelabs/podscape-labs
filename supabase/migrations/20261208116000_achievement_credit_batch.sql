-- Explicit service-only rollout. No balances are modified by installing this migration.
create or replace function public.apply_achievement_reward_credit_batch(p_after uuid default null,p_limit integer default 25)
returns table(member_id uuid,credited_exp bigint)
language plpgsql security invoker set search_path='' as $$
declare candidate uuid;
begin
 for candidate in
  select distinct p.user_id from public.preview_achievement_reward_credits() p
  where p_after is null or p.user_id>p_after
  order by p.user_id limit least(100,greatest(1,coalesce(p_limit,25)))
 loop
  member_id:=candidate;
  credited_exp:=public.apply_achievement_reward_credits(candidate);
  return next;
 end loop;
end; $$;
revoke all on function public.apply_achievement_reward_credit_batch(uuid,integer) from public,anon,authenticated;
grant execute on function public.apply_achievement_reward_credit_batch(uuid,integer) to service_role;
create or replace function public.achievement_reward_credit_summary()
returns table(affected_members bigint,affected_unlocks bigint,total_credit_exp bigint)
language sql security invoker set search_path='' as $$
 select count(distinct p.user_id),count(*),coalesce(sum(p.credit_exp),0)::bigint
 from public.preview_achievement_reward_credits() p;
$$;
revoke all on function public.achievement_reward_credit_summary() from public,anon,authenticated;
grant execute on function public.achievement_reward_credit_summary() to service_role;
