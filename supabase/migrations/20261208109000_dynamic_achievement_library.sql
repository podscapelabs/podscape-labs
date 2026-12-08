-- Invoker permissions preserve existing definition and own-unlock RLS.
create function public.list_dynamic_achievements(
 p_family text default null,p_subject text default null,
 p_status text default 'all',p_after text default '',p_limit integer default 24
) returns table(
 achievement_key text,family_key text,subject_id text,threshold bigint,
 exp integer,evidence text,unlocked_at timestamptz
) language sql stable security invoker set search_path='' as $$
 select d.achievement_key,d.family_key,d.subject_id,d.threshold,d.exp,d.evidence,u.unlocked_at
 from public.dynamic_achievement_definitions d
 left join public.dynamic_achievement_unlocks u
 on u.achievement_key=d.achievement_key and u.user_id=(select auth.uid())
 where (select auth.uid()) is not null
 and d.enabled and d.achievement_key>coalesce(p_after,'')
 and (p_family is null or d.family_key=p_family)
 and (p_subject is null or d.subject_id=p_subject)
 and (p_status='all' or (p_status='unlocked' and u.unlocked_at is not null)
 or (p_status='locked' and u.unlocked_at is null))
 order by d.achievement_key
 limit greatest(1,least(coalesce(p_limit,24),100));
$$;
revoke all on function public.list_dynamic_achievements(text,text,text,text,integer) from public,anon,authenticated;
grant execute on function public.list_dynamic_achievements(text,text,text,text,integer) to authenticated;
create index dynamic_achievement_library_family_idx on public.dynamic_achievement_definitions(family_key,achievement_key) where enabled;
create index dynamic_achievement_library_subject_idx on public.dynamic_achievement_definitions(subject_id,achievement_key) where enabled;
