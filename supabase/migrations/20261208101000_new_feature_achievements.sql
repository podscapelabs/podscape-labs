insert into public.achievement_reward_rules(achievement_key,exp) values ('wishlist_first',15),('wishlist_ten',50),('breeding_first',30),('breeding_five',100) on conflict do nothing;
create or replace function public.reconcile_member_new_feature_achievements(p_user_id uuid)
returns integer language plpgsql security definer set search_path='' as $$
declare w bigint; b bigint; r record; awarded integer:=0;
begin
 perform 1 from auth.users where id=p_user_id for update;
 if not found then raise exception 'Unknown member'; end if;
 select count(*) into w from public.member_species_wishlist where user_id=p_user_id;
 select count(distinct (created_at at time zone 'UTC')::date) into b from public.keeper_events where user_id=p_user_id and kind='breeding';
 for r in select v.key,a.exp from (values ('wishlist_first',w>=1),('wishlist_ten',w>=10),('breeding_first',b>=1),('breeding_five',b>=5)) v(key,eligible) join public.achievement_reward_rules a on a.achievement_key=v.key where v.eligible loop
 insert into public.member_achievements(user_id,achievement_key) values(p_user_id,r.key) on conflict do nothing;
 if not found then continue; end if;
 insert into public.member_progress_events(user_id,event_key,source,exp_delta,coin_delta) values(p_user_id,'achievement:'||r.key,'achievement',r.exp,0) on conflict do nothing;
 if found then
 insert into public.member_progress(user_id,total_exp,pod_coins) values(p_user_id,r.exp,0) on conflict(user_id) do update set total_exp=public.member_progress.total_exp+excluded.total_exp,updated_at=now();
 awarded:=awarded+1;
 end if;
 end loop;
 return awarded;
end;
$$;
revoke all on function public.reconcile_member_new_feature_achievements(uuid) from public,anon,authenticated;
grant execute on function public.reconcile_member_new_feature_achievements(uuid) to service_role;
