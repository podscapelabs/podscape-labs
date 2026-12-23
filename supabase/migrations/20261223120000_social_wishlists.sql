begin;
create table public.shared_species_wishes (
 user_id uuid not null,
 species_id text not null,
 primary key(user_id,species_id),
 foreign key(user_id,species_id) references public.member_species_wishlist(user_id,species_id) on delete cascade
);
create index shared_species_wishes_species on public.shared_species_wishes(species_id);
alter table public.shared_species_wishes enable row level security;
revoke all on public.shared_species_wishes from anon,authenticated;
grant select,insert,delete on public.shared_species_wishes to service_role;
commit;
