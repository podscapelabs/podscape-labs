create table public.member_notifications (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 event_key text not null,
 title text not null,
 body text not null,
 href text not null check (href like '/ledger/%'),
 created_at timestamptz not null default now(),
 read_at timestamptz,
 unique(user_id,event_key)
);
alter table public.member_notifications enable row level security;
revoke all on public.member_notifications from anon,authenticated;
grant select on public.member_notifications to authenticated;
grant update(read_at) on public.member_notifications to authenticated;
grant all on public.member_notifications to service_role;
create policy own_notification_read on public.member_notifications for select to authenticated using ((select auth.uid())=user_id);
create policy own_notification_update on public.member_notifications for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create index member_notifications_inbox on public.member_notifications(user_id,created_at desc);
alter table public.species_requests add column fulfilled_species_id text;
create function public.fulfill_species_request(p_id uuid,p_species_id text,p_slug text)
returns void language plpgsql security invoker set search_path='' as $$
declare req public.species_requests%rowtype;
begin
 select * into req from public.species_requests where id=p_id for update;
 if not found or req.handled then raise exception 'Request unavailable'; end if;
 if p_slug !~ '^[a-zA-Z0-9_-]+$' then raise exception 'Invalid species slug'; end if;
 update public.species_requests set handled=true,fulfilled_species_id=p_species_id where not handled and lower(trim(name))=lower(trim(req.name));
 insert into public.member_notifications(user_id,event_key,title,body,href)
 select distinct created_by,'species-fulfilled:'||p_species_id,'Your species request is fulfilled!',req.name||' has been added to the Index.','/ledger/'||p_slug
 from public.species_requests where fulfilled_species_id=p_species_id and lower(trim(name))=lower(trim(req.name)) and created_by is not null
 on conflict(user_id,event_key) do nothing;
end;
$$;
revoke all on function public.fulfill_species_request(uuid,text,text) from public,anon,authenticated;
grant execute on function public.fulfill_species_request(uuid,text,text) to service_role;
