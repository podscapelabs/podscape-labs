-- Staged only. No active reward changes.
create table public.dynamic_achievement_definitions (
 achievement_key text primary key,
 family_key text not null,
 subject_id text not null,
 version integer not null check(version>0),
 threshold bigint not null check(threshold>0),
 exp integer not null default 0 check(exp>=0),
 evidence text not null check(evidence in ('keeper-reported','server-verified','market-estimate')),
 enabled boolean not null default false,
 unique(family_key,subject_id,threshold)
);
create index dynamic_achievement_family_page_idx on public.dynamic_achievement_definitions(family_key,subject_id,threshold) where enabled;
create table public.dynamic_achievement_eligibility (
 user_id uuid not null references auth.users(id) on delete cascade,
 family_key text not null,
 subject_id text not null,
 eligible_since timestamptz not null default now(),
 primary key(user_id,family_key,subject_id)
);
create index dynamic_achievement_eligible_cohort_idx on public.dynamic_achievement_eligibility(family_key,subject_id,user_id);
create table public.dynamic_achievement_unlocks (
 user_id uuid not null references auth.users(id) on delete cascade,
 achievement_key text not null references public.dynamic_achievement_definitions(achievement_key),
 unlocked_at timestamptz not null default now(),
 exp_awarded integer not null check(exp_awarded>=0),
 definition_version integer not null check(definition_version>0),
 primary key(user_id,achievement_key)
);
create index dynamic_achievement_unlock_cohort_idx on public.dynamic_achievement_unlocks(achievement_key,user_id);
create index dynamic_achievement_member_history_idx on public.dynamic_achievement_unlocks(user_id,unlocked_at desc,achievement_key);
create table public.dynamic_achievement_rarity (
 achievement_key text primary key references public.dynamic_achievement_definitions(achievement_key),
 percentage numeric(5,2) not null check(percentage between 0 and 100),
 rarity text not null check(rarity in ('common','uncommon','rare','epic','legendary','mythic')),
 calculated_at timestamptz not null default now()
);
alter table public.dynamic_achievement_definitions enable row level security;
alter table public.dynamic_achievement_eligibility enable row level security;
alter table public.dynamic_achievement_unlocks enable row level security;
alter table public.dynamic_achievement_rarity enable row level security;
revoke all on public.dynamic_achievement_definitions,public.dynamic_achievement_eligibility,public.dynamic_achievement_unlocks,public.dynamic_achievement_rarity from public,anon,authenticated;
grant select on public.dynamic_achievement_definitions,public.dynamic_achievement_unlocks,public.dynamic_achievement_rarity to authenticated;
grant select,insert,update,delete on public.dynamic_achievement_definitions,public.dynamic_achievement_eligibility,public.dynamic_achievement_unlocks,public.dynamic_achievement_rarity to service_role;
create policy dynamic_definition_read on public.dynamic_achievement_definitions for select to authenticated using (enabled);
create policy dynamic_unlock_read on public.dynamic_achievement_unlocks for select to authenticated using ((select auth.uid())=user_id);
create policy dynamic_rarity_read on public.dynamic_achievement_rarity for select to authenticated using (exists(select 1 from public.dynamic_achievement_definitions d where d.achievement_key=dynamic_achievement_rarity.achievement_key and d.enabled));
