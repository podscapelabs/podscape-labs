create function public.search_achievement_mastery_families(p_user_id uuid,p_families text[],p_after_family text,p_after_subject text,p_limit integer,p_subjects text[])
returns table(family_key text,subject_id text,total_tiers bigint,earned_tiers bigint,next_threshold bigint)
language sql stable security invoker set search_path='' as $$
 select d.family_key,d.subject_id,count(*),count(u.achievement_key),min(d.threshold) filter(where u.achievement_key is null)
 from public.dynamic_achievement_definitions d left join public.dynamic_achievement_unlocks u on u.achievement_key=d.achievement_key and u.user_id=p_user_id
 where p_user_id is not null and (d.enabled or u.achievement_key is not null)
 and (p_families is null or d.family_key=any(p_families))
 and (p_subjects is null or d.subject_id=any(p_subjects))
 and (d.family_key collate "C",d.subject_id collate "C")>(coalesce(p_after_family,'') collate "C",coalesce(p_after_subject,'') collate "C")
 group by d.family_key,d.subject_id order by d.family_key collate "C",d.subject_id collate "C"
 limit least(101,greatest(1,coalesce(p_limit,24)));
$$;
revoke all on function public.search_achievement_mastery_families(uuid,text[],text,text,integer,text[]) from public,anon,authenticated;
grant execute on function public.search_achievement_mastery_families(uuid,text[],text,text,integer,text[]) to service_role;
