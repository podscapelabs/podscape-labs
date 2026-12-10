-- Apply before deploying Community Desk.
create table if not exists public.podscape_community_groups (
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(name) between 1 and 100),
 href text not null check (href ~ '^https://(www\.|m\.)?facebook\.com/groups/[^/]' and char_length(href)<=1000),
 description text not null default '' check (char_length(description)<=300),
 category text not null default '' check (char_length(category)<=60),
 image_url text not null default '' check (image_url='' or (image_url like 'https://%' and char_length(image_url)<=1000)),
 position integer not null default 0 check (position between 0 and 9999),
 published boolean not null default false
);
alter table public.podscape_community_groups enable row level security;
revoke all on public.podscape_community_groups from public, anon, authenticated;
grant select,insert,update,delete on public.podscape_community_groups to service_role;
create index if not exists podscape_community_groups_published_order on public.podscape_community_groups(position,name) where published;
