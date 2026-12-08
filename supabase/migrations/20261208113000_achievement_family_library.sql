create index if not exists dynamic_achievement_family_subject_key on public.dynamic_achievement_definitions(family_key,subject_id,achievement_key);
create or replace function public.list_achievement_mastery_families(
 p_user_id uuid,p_families text[] default null,p_after_family text default '',p_after_subject text default '',p_limit integer default 24
) returns table(family_key text,subject_id text,total_tiers bigint,earned_tiers bigint,next_threshold bigint)
language sql stable security invoker set search_path='' as $$
 select d.family_key,d.subject_id,count(*),count(u.achievement_key),min(d.threshold) filter(where u.achievement_key is null)
 from public.dynamic_achievement_definitions d
 left join public.dynamic_achievement_unlocks u on u.achievement_key=d.achievement_key and u.user_id=p_user_id
 where p_user_id is not null and (d.enabled or u.achievement_key is not null)
 and (p_families is null or d.family_key=any(p_families))
 and (d.family_key collate "C",d.subject_id collate "C")>(coalesce(p_after_family,'') collate "C",coalesce(p_after_subject,'') collate "C")
 group by d.family_key,d.subject_id
 order by d.family_key collate "C",d.subject_id collate "C"
 limit least(101,greatest(1,coalesce(p_limit,24)));
$$;
revoke all on function public.list_achievement_mastery_families(uuid,text[],text,text,integer) from public,anon,authenticated;
grant execute on function public.list_achievement_mastery_families(uuid,text[],text,text,integer) to service_role;
