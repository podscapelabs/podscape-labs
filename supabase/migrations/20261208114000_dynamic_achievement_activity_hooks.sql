alter table public.dynamic_achievement_queue add column if not exists attempts integer not null default 0;
alter table public.dynamic_achievement_queue add column if not exists available_at timestamptz not null default now();
create index if not exists dynamic_achievement_queue_available on public.dynamic_achievement_queue(available_at,requested_at,user_id);
-- Trigger receives the owner from the persisted row, never a client RPC argument.
create or replace function public.queue_keeper_achievement_change()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' then
  perform public.enqueue_dynamic_achievement_reconciliation(old.user_id);
 elsif tg_op='UPDATE' then
  perform public.enqueue_dynamic_achievement_reconciliation(new.user_id);
  if old.user_id is distinct from new.user_id then perform public.enqueue_dynamic_achievement_reconciliation(old.user_id); end if;
 else
  perform public.enqueue_dynamic_achievement_reconciliation(new.user_id);
 end if;
 return null;
end; $$;
revoke all on function public.queue_keeper_achievement_change() from public,anon,authenticated;
drop trigger if exists keeper_enclosures_achievement_queue on public.keeper_enclosures;
create trigger keeper_enclosures_achievement_queue after insert or update or delete on public.keeper_enclosures for each row execute function public.queue_keeper_achievement_change();
drop trigger if exists keeper_events_achievement_queue on public.keeper_events;
create trigger keeper_events_achievement_queue after insert or update or delete on public.keeper_events for each row execute function public.queue_keeper_achievement_change();
create or replace function public.process_dynamic_achievement_queue_item()
returns uuid language plpgsql security invoker set search_path='' as $$
declare member_id uuid;
begin
 select q.user_id into member_id from public.dynamic_achievement_queue q
 where q.available_at<=now() order by q.requested_at,q.user_id limit 1 for update skip locked;
 if member_id is null then return null; end if;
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
