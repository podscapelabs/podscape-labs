-- Future unlocks only; no historical notification backfill.
create or replace function public.notify_member_achievement_unlock()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.member_notifications(user_id,event_key,title,body,href)
  values(new.user_id,'achievement_unlocked:'||new.achievement_key,'Achievement unlocked','You earned a new achievement! Visit My Progress to discover your latest unlock.','/account/progress')
  on conflict(user_id,event_key) do nothing;
  return new;
exception when others then
  -- A notification failure must never roll back an earned achievement or EXP.
  raise warning 'Achievement notification failed (SQLSTATE %)', SQLSTATE;
  return new;
end;
$$;
revoke all on function public.notify_member_achievement_unlock() from public, anon, authenticated;
grant execute on function public.notify_member_achievement_unlock() to service_role;
drop trigger if exists notify_member_achievement_unlock on public.member_achievements;
create trigger notify_member_achievement_unlock after insert on public.member_achievements for each row execute function public.notify_member_achievement_unlock();
drop trigger if exists notify_member_achievement_unlock on public.dynamic_achievement_unlocks;
create trigger notify_member_achievement_unlock after insert on public.dynamic_achievement_unlocks for each row execute function public.notify_member_achievement_unlock();
