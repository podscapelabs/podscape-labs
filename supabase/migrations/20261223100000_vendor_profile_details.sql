begin;
alter table public.vendor_profiles
 add column if not exists city text not null default '' check (char_length(city)<=100),
 add column if not exists dispatch_notes text not null default '' check (char_length(dispatch_notes)<=240),
 drop constraint if exists vendor_profiles_description_check;
alter table public.vendor_profiles add constraint vendor_profiles_description_check check(char_length(description)<=3000);
commit;
