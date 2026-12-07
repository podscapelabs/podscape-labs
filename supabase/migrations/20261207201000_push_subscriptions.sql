create table public.member_push_subscriptions (
 endpoint text primary key check(char_length(endpoint)<=2048),
 user_id uuid not null references auth.users(id) on delete cascade,
 p256dh text not null,
 auth_secret text not null,
 created_at timestamptz not null default now()
);
alter table public.member_push_subscriptions enable row level security;
revoke all on public.member_push_subscriptions from anon,authenticated;
grant all on public.member_push_subscriptions to service_role;
create index member_push_subscriptions_user_idx on public.member_push_subscriptions(user_id);
