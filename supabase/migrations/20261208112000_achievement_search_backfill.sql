create or replace function public.refresh_achievement_search_metadata(p_rows jsonb)
returns integer language plpgsql security invoker set search_path='' as $$
declare changed integer;
begin
 if p_rows is null or jsonb_typeof(p_rows)<>'array' then raise exception 'Expected array'; end if;
 if jsonb_array_length(p_rows)>1000 then raise exception 'Batch too large'; end if;
 update public.dynamic_achievement_definitions d set search_text=lower(r.search_text)
 from jsonb_to_recordset(p_rows) as r(achievement_key text,search_text text)
 where d.achievement_key=r.achievement_key and r.search_text is not null
 and length(r.search_text) between 1 and 4000
 and d.search_text is distinct from lower(r.search_text);
 get diagnostics changed=row_count;
 return changed;
end; $$;
revoke all on function public.refresh_achievement_search_metadata(jsonb) from public,anon,authenticated;
grant execute on function public.refresh_achievement_search_metadata(jsonb) to service_role;
