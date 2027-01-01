-- SUPERSEDED by keeper-profile-privacy-cutover.sql. Do not apply separately.
-- REVIEW ONLY: apply after owner approval and isolated RLS/privacy tests.
-- Existing per-species sharing never implies account-wide consent.
alter table public.customer_profiles add column wishlist_public boolean not null default false;
grant update(wishlist_public) on public.customer_profiles to authenticated;
-- Existing owner-only customer_profiles policies still govern updates.
-- Service-only atomic read: return only username and wishlist IDs if actively opted in.
create function public.read_shared_wishlist(p_user_id uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('name',case when p.display_name like '%@%' or btrim(p.display_name)='' then 'Keeper' else p.display_name end,'species_ids',
  coalesce((select jsonb_agg(w.species_id order by w.species_id) from public.member_species_wishlist w where w.user_id=p.id),'[]'::jsonb))
 from public.customer_profiles p where p.id=p_user_id and p.wishlist_public
$$;
revoke all on function public.read_shared_wishlist(uuid) from public,anon,authenticated;
grant execute on function public.read_shared_wishlist(uuid) to service_role;
-- Verify default false, cross-account update denied, opt-in exposes only chosen wishlist,
-- opt-out immediately returns null; existing wishlists/old sharing records remain unchanged.
