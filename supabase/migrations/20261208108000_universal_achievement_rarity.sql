-- Global rarity uses a consistent cohort of recently active members.
-- Existing cohort-specific cache remains available as secondary context.
create table public.universal_achievement_rarity (
 achievement_key text primary key,
 percentage numeric(5,2) not null check(percentage between 0 and 100),
 rarity text not null check(rarity in ('common','uncommon','rare','epic','legendary','mythic')),
 calculated_at timestamptz not null default now()
);
alter table public.universal_achievement_rarity enable row level security;
revoke all on public.universal_achievement_rarity from public,anon,authenticated;
-- Service-only until secret achievement visibility is enforced by the API.
grant select,insert,update,delete on public.universal_achievement_rarity to service_role;
create index if not exists member_achievements_rarity_key_idx on public.member_achievements(achievement_key,user_id);
create function public.refresh_universal_achievement_rarity(p_after text default '',p_limit integer default 250)
returns text language plpgsql security invoker set search_path='' as $$
declare keys text[]; last_key text;
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('universal-achievement-rarity',0));
 select array_agg(s.k order by s.k),max(s.k) into keys,last_key from (
 select k from (
 select achievement_key as k from public.achievement_reward_rules
 union select achievement_key from public.member_achievements
 union select achievement_key from public.dynamic_achievement_definitions where enabled
 union select achievement_key from public.universal_achievement_rarity
 ) all_keys where k>coalesce(p_after,'') order by k limit greatest(1,least(coalesce(p_limit,250),1000))
 ) s;
 if last_key is null then return null; end if;
 delete from public.universal_achievement_rarity where achievement_key=any(keys);
 insert into public.universal_achievement_rarity(achievement_key,percentage,rarity)
 with active as materialized (
 select id from auth.users where last_sign_in_at>=now()-interval '90 days'
 ), cohort as (select count(*) as n from active),
 earned as (
 select a.user_id,case when a.achievement_key='field_observer' then 'ledger_five_species' else a.achievement_key end as k
 from public.member_achievements a join active on active.id=a.user_id
 where a.achievement_key=any(keys) or (a.achievement_key='field_observer' and 'ledger_five_species'=any(keys))
 union
 select u.user_id,u.achievement_key from public.dynamic_achievement_unlocks u join active on active.id=u.user_id
 where u.achievement_key=any(keys)
 ), rates as (
 select k,100::numeric*count(*)/cohort.n as pct from earned cross join cohort
 where cohort.n>=100 group by k,cohort.n having count(*)>=5
 )
 select k,round(pct,2),case when pct>=50 then 'common' when pct>=25 then 'uncommon'
 when pct>=10 then 'rare' when pct>=2 then 'epic' when pct>=0.1 then 'legendary' else 'mythic' end
 from rates where k=any(keys);
 return last_key;
end;
$$;
revoke all on function public.refresh_universal_achievement_rarity(text,integer) from public,anon,authenticated;
grant execute on function public.refresh_universal_achievement_rarity(text,integer) to service_role;
