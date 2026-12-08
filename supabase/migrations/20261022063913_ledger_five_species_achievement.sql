create table if not exists public.member_species_views (
 user_id uuid not null references auth.users(id) on delete cascade,
 species_id text not null references public.species_records(id) on delete cascade,
 first_viewed_at timestamptz not null default now(),
 primary key (user_id,species_id)
);
alter table public.member_species_views enable row level security;
revoke all on public.member_species_views from public,anon,authenticated;
grant select on public.member_species_views to authenticated;
create policy "Read own species views" on public.member_species_views for select to authenticated using ((select auth.uid())=user_id);

-- Trusted server only: one transaction inserts the distinct species view, unlock,
-- audit event, and balance credit. Client users cannot invoke this function.
create or replace function public.record_species_discovery(p_user_id uuid,p_species_id text)
returns table(view_count bigint,achievement_unlocked boolean)
language plpgsql security definer set search_path = ''
as $$
declare n bigint; unlocked boolean := false;
begin
 if p_user_id is null or p_species_id is null then raise exception 'Invalid discovery'; end if;
 if not exists(select 1 from auth.users where id=p_user_id) then raise exception 'Unknown member'; end if;
 if not exists(select 1 from public.species_records where id=p_species_id and record->>'kind'='species' and coalesce(record->>'archivedAt','')='') then raise exception 'Unknown species'; end if;
 insert into public.member_species_views(user_id,species_id) values(p_user_id,p_species_id) on conflict do nothing;
 -- Serialize milestone evaluation for this member to avoid concurrent fifth-view races.
 perform 1 from auth.users where id=p_user_id for update;
 select count(*) into n from public.member_species_views where user_id=p_user_id;
 if n>=5 then
   insert into public.member_achievements(user_id,achievement_key)
   values(p_user_id,'ledger_five_species') on conflict do nothing;
   unlocked := found;
   if unlocked then
     insert into public.member_progress_events(user_id,event_key,source,exp_delta,coin_delta)
     values(p_user_id,'achievement:ledger_five_species','achievement',50,25)
     on conflict do nothing;
     if found then
       insert into public.member_progress(user_id,total_exp,pod_coins)
       values(p_user_id,50,25)
       on conflict(user_id) do update set total_exp=public.member_progress.total_exp+50,pod_coins=public.member_progress.pod_coins+25,updated_at=now();
     end if;
   end if;
 end if;
 return query select n,unlocked;
end;$$;
revoke all on function public.record_species_discovery(uuid,text) from public,anon,authenticated;
grant execute on function public.record_species_discovery(uuid,text) to service_role;
