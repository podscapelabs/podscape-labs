-- Explicit opt-in operation; migration does not execute it.
create or replace function public.apply_achievement_reward_credits(p_user_id uuid)
returns bigint language plpgsql security definer set search_path='' as $$
declare credit record; credited bigint:=0;
begin
 if p_user_id is null then raise exception 'Missing member'; end if;
 perform 1 from auth.users where id=p_user_id for update;
 if not found then raise exception 'Unknown member'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text||':achievement-rebalance',0));
 for credit in select * from public.preview_achievement_reward_credits() p where p.user_id=p_user_id
 loop
 insert into public.member_progress_events(user_id,event_key,source,exp_delta,coin_delta)
 values(p_user_id,'achievement-rebalance:'||credit.achievement_key||':'||credit.target_exp::text,'achievement-rebalance',credit.credit_exp,0)
 on conflict(user_id,event_key) do nothing;
 if found then credited:=credited+credit.credit_exp; end if;
 end loop;
 if credited>0 then
 insert into public.member_progress(user_id,total_exp,pod_coins) values(p_user_id,credited,0)
 on conflict(user_id) do update set total_exp=public.member_progress.total_exp+excluded.total_exp,updated_at=now();
 end if;
 return credited;
end;
$$;
revoke all on function public.apply_achievement_reward_credits(uuid) from public,anon,authenticated;
grant execute on function public.apply_achievement_reward_credits(uuid) to service_role;
