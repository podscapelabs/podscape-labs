-- Refresh a bounded keyset page; caller schedules successive pages.
create function public.refresh_dynamic_achievement_rarity(p_after text default '',p_limit integer default 250)
returns text language plpgsql security invoker set search_path='' as $$
declare keys text[]; last_key text;
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('dynamic-achievement-rarity',0));
 select array_agg(s.achievement_key order by s.achievement_key),max(s.achievement_key)
 into keys,last_key from (
 select d.achievement_key from public.dynamic_achievement_definitions d
 where d.achievement_key>coalesce(p_after,'')
 order by d.achievement_key limit greatest(1,least(coalesce(p_limit,250),1000))
 ) s;
 if last_key is null then return null; end if;
 -- Remove stale or suppressed results in the same transaction.
 delete from public.dynamic_achievement_rarity where achievement_key=any(keys);
 insert into public.dynamic_achievement_rarity(achievement_key,percentage,rarity,calculated_at)
 with cohorts as (
 select d.achievement_key,count(e.user_id) as eligible,count(u.user_id) as unlocked
 from public.dynamic_achievement_definitions d
 join public.dynamic_achievement_eligibility e on e.family_key=d.family_key and e.subject_id=d.subject_id
 left join public.dynamic_achievement_unlocks u on u.achievement_key=d.achievement_key and u.user_id=e.user_id
 where d.enabled and d.achievement_key=any(keys)
 group by d.achievement_key
 ), rates as (
 select achievement_key,100::numeric*unlocked/eligible as pct from cohorts
 where eligible>=100 and unlocked>=5 and unlocked<=eligible
 )
 select achievement_key,round(pct,2),case
 when pct>=50 then 'common' when pct>=25 then 'uncommon'
 when pct>=10 then 'rare' when pct>=2 then 'epic'
 when pct>=0.1 then 'legendary' else 'mythic' end,now()
 from rates;
 return last_key;
end;
$$;
revoke all on function public.refresh_dynamic_achievement_rarity(text,integer) from public,anon,authenticated;
grant execute on function public.refresh_dynamic_achievement_rarity(text,integer) to service_role;
