create table public.member_achievement_showcase (
 user_id uuid primary key references auth.users(id) on delete cascade,
 badge_keys text[] not null default '{}' check(cardinality(badge_keys)<=3),
 updated_at timestamptz not null default now()
);
alter table public.member_achievement_showcase enable row level security;
revoke all on public.member_achievement_showcase from public,anon,authenticated;
grant select,insert,update on public.member_achievement_showcase to service_role;
