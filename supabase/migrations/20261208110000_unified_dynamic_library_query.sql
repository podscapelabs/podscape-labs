-- Called only by the authenticated server endpoint, never directly by clients.
create or replace function public.query_dynamic_achievement_library(
 p_user_id uuid,p_families text[] default null,p_subjects text[] default null,
 p_status text default 'all',p_rarity text default null,p_after text default '',p_limit integer default 25
) returns table(achievement_key text,family_key text,subject_id text,threshold bigint,exp integer,version integer,evidence text,enabled boolean,unlocked_at timestamptz,rarity text,percentage numeric)
language sql stable security invoker set search_path='' as $$
 select d.achievement_key,d.family_key,d.subject_id,d.threshold,d.exp,d.version,d.evidence,d.enabled,u.unlocked_at,r.rarity,r.percentage
 from public.dynamic_achievement_definitions d
 left join public.dynamic_achievement_unlocks u on u.achievement_key=d.achievement_key and u.user_id=p_user_id
 left join public.universal_achievement_rarity r on r.achievement_key=d.achievement_key
 where p_user_id is not null and (d.enabled or u.unlocked_at is not null)
 and (p_families is null or d.family_key=any(p_families))
 and (p_subjects is null or d.subject_id=any(p_subjects))
 and (p_status='all' or (p_status='earned' and u.unlocked_at is not null) or (p_status='locked' and u.unlocked_at is null))
 and (p_rarity is null or r.rarity=p_rarity)
 and d.achievement_key collate "C">coalesce(p_after,'') collate "C"
 order by d.achievement_key collate "C"
 limit least(101,greatest(1,coalesce(p_limit,25)));
$$;
revoke all on function public.query_dynamic_achievement_library(uuid,text[],text[],text,text,text,integer) from public,anon,authenticated;
grant execute on function public.query_dynamic_achievement_library(uuid,text[],text[],text,text,text,integer) to service_role;
create index if not exists dynamic_library_binary_key on public.dynamic_achievement_definitions(achievement_key collate "C");
