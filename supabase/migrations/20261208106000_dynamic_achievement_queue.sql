create table public.dynamic_achievement_queue (
 user_id uuid primary key references auth.users(id) on delete cascade,
 requested_at timestamptz not null default now()
);
create index dynamic_achievement_queue_order on public.dynamic_achievement_queue(requested_at,user_id);
alter table public.dynamic_achievement_queue enable row level security;
revoke all on public.dynamic_achievement_queue from public,anon,authenticated;
grant select,insert,update,delete on public.dynamic_achievement_queue to service_role;

-- Explicit server enqueue; no client-facing trigger enabled during staging.
create function public.enqueue_dynamic_achievement_reconciliation(p_user_id uuid)
returns void language sql security invoker set search_path='' as $$
 insert into public.dynamic_achievement_queue(user_id) values(p_user_id)
 on conflict(user_id) do update set requested_at=least(public.dynamic_achievement_queue.requested_at,excluded.requested_at);
$$;
revoke all on function public.enqueue_dynamic_achievement_reconciliation(uuid) from public,anon,authenticated;
grant execute on function public.enqueue_dynamic_achievement_reconciliation(uuid) to service_role;

-- Process one member per transaction. Concurrent workers skip claimed rows.
-- Failure rolls back the deletion and awards, leaving the job available for retry.
create function public.process_dynamic_achievement_queue_item()
returns uuid language plpgsql security invoker set search_path='' as $$
declare member_id uuid;
begin
 select q.user_id into member_id from public.dynamic_achievement_queue q
 order by q.requested_at,q.user_id limit 1 for update skip locked;
 if member_id is null then return null; end if;
 perform public.reconcile_dynamic_colony_metrics(member_id);
 perform public.reconcile_dynamic_activity_metrics(member_id);
 delete from public.dynamic_achievement_queue where user_id=member_id;
 return member_id;
end;
$$;
revoke all on function public.process_dynamic_achievement_queue_item() from public,anon,authenticated;
grant execute on function public.process_dynamic_achievement_queue_item() to service_role;
