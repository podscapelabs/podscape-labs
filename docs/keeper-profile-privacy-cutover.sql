-- REVIEW ONLY. Execute after wishlist-privacy-cutover.sql and isolated tests.
-- Existing RLS remains owner-only. No backfill or inferred consent from rankings or wishlist history.
begin;
alter table public.customer_profiles
 add column keeper_profile_public boolean not null default false,
 add column keeper_collection_public boolean not null default false,
 add column keeper_progress_public boolean not null default false,
 add column keeper_mastery_public boolean not null default false;
grant update(keeper_profile_public,keeper_collection_public,keeper_progress_public,keeper_mastery_public) on public.customer_profiles to authenticated;
create index keeper_public_username_idx on public.customer_profiles (lower(display_name)) where keeper_profile_public;

-- Only server-validated member viewers reach the service RPCs; profile FK enforces existing account.
-- No privilege grant on auth.users is needed.
-- Atomic projection of discovery flags and up to three opted-in wishlist catalogue IDs only; no UUIDs, emails, private account metadata or counts.
create function public.list_public_keepers(p_query text,p_wishlists boolean,p_offset integer)
returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(v) order by lower(v.username)),'[]'::jsonb)
 from (
  select p.display_name as username,p.wishlist_public as wishlist,p.keeper_collection_public as collection,
    p.keeper_mastery_public as mastery,p.keeper_progress_public as progress,
    case when p.wishlist_public then coalesce((
     select jsonb_agg(w.species_id) from (select x.species_id from public.member_species_wishlist x
      join public.species_records s on s.id=x.species_id and s.record->>'kind'='species' and s.record->>'status'='published' and coalesce(s.record->>'archivedAt','')=''
      where x.user_id=p.id order by x.species_id limit 3) w
    ),'[]'::jsonb) end as wishlist_ids
  from public.customer_profiles p
  where p.keeper_profile_public and p.display_name ~ '^[A-Za-z0-9_]{3,24}$'
    and (not coalesce(p_wishlists,false) or p.wishlist_public)
    and position(lower(left(coalesce(p_query,''),24)) in lower(p.display_name))>0
  order by lower(p.display_name) offset greatest(0,least(coalesce(p_offset,0),240000)) limit 25
 ) v
$$;
-- Each optional section returns NULL unless independently opted in. Empty array is an
-- intentionally shared empty list. Only catalogue identifiers, no enclosure information.
create function public.read_public_keeper(p_username text)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object(
  'username',p.display_name,
  'wishlist',case when p.wishlist_public then coalesce((
   select jsonb_agg(w.species_id order by w.species_id) from public.member_species_wishlist w where w.user_id=p.id
  ),'[]'::jsonb) end,
  'collection',case when p.keeper_collection_public then coalesce((
   select jsonb_agg(distinct c.species_id) from public.keeper_enclosures c
   where c.user_id=p.id and not c.is_archived and c.quantity>0 and c.status not in ('planning','no-longer-kept')
  ),'[]'::jsonb) end,
  'exp',case when p.keeper_progress_public then coalesce((
   select m.total_exp from public.member_progress m where m.user_id=p.id
  ),0) end,
  'mastery',case when p.keeper_mastery_public then coalesce((
   select jsonb_agg(a.subject_id order by a.subject_id) from (
    select d.subject_id from public.dynamic_achievement_unlocks x
    join public.dynamic_achievement_definitions d on d.achievement_key=x.achievement_key
    where x.user_id=p.id and d.family_key in ('species_population','species_longevity','species_breeding')
    group by d.subject_id
    having max(d.threshold) filter(where d.family_key='species_population')>=100
       and max(d.threshold) filter(where d.family_key='species_longevity')>=365
       and max(d.threshold) filter(where d.family_key='species_breeding')>=1
   ) a
  ),'[]'::jsonb) end
 )
 from public.customer_profiles p
 where p.keeper_profile_public and p.display_name ~ '^[A-Za-z0-9_]{3,24}$'
   and lower(p.display_name)=lower(p_username)
$$;
-- Keep an older direct wishlist link subject to the exact same master visibility switch.
create or replace function public.read_shared_wishlist(p_user_id uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('name',p.display_name,'species_ids',
  coalesce((select jsonb_agg(w.species_id order by w.species_id) from public.member_species_wishlist w where w.user_id=p.id),'[]'::jsonb))
 from public.customer_profiles p
 where p.id=p_user_id and p.wishlist_public and p.keeper_profile_public and p.display_name ~ '^[A-Za-z0-9_]{3,24}$'
$$;
revoke all on function public.list_public_keepers(text,boolean,integer),public.read_public_keeper(text),public.read_shared_wishlist(uuid) from public,anon,authenticated;
grant execute on function public.list_public_keepers(text,boolean,integer),public.read_public_keeper(text),public.read_shared_wishlist(uuid) to service_role;
commit;
-- Before release: isolated signed-in two-account test: default hidden, opt-in, individual
-- field revocation, master revocation, case-insensitive username lookup, directory filter,
-- pagination, unauthenticated/ordinary role denied RPC execution, no private column leaks,
-- owner-only settings update and direct wishlist revocation. Check grants and RLS.
