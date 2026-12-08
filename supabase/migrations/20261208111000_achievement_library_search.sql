create extension if not exists pg_trgm with schema extensions;
alter table public.dynamic_achievement_definitions add column if not exists search_text text not null default '';
create index if not exists dynamic_achievement_search_trgm on public.dynamic_achievement_definitions using gin (search_text extensions.gin_trgm_ops);
-- Search text is populated by the registry publisher using the canonical display title,
-- species identity, category and evidence description. No user-supplied text is trusted.
create or replace function public.query_dynamic_achievement_library_search(
 p_user_id uuid,p_families text[] default null,p_subjects text[] default null,
 p_status text default 'all',p_rarity text default null,p_after text default '',p_limit integer default 25,p_query text default ''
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
 and (coalesce(p_query,'')='' or d.search_text like '%'||replace(replace(replace(lower(p_query),chr(92),chr(92)||chr(92)),'%',chr(92)||'%'),'_',chr(92)||'_')||'%' escape chr(92))
 and d.achievement_key collate "C">coalesce(p_after,'') collate "C"
 order by d.achievement_key collate "C"
 limit least(101,greatest(1,coalesce(p_limit,25)));
$$;
revoke all on function public.query_dynamic_achievement_library_search(uuid,text[],text[],text,text,text,integer,text) from public,anon,authenticated;
grant execute on function public.query_dynamic_achievement_library_search(uuid,text[],text[],text,text,text,integer,text) to service_role;
