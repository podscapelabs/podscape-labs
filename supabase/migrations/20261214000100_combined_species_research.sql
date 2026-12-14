-- Owner server action validates the payload. Lock the reviewed version for both writes.
create or replace function public.save_combined_species_research(
  p_id text, p_expected timestamptz, p_record jsonb, p_rows jsonb
) returns void language plpgsql security invoker set search_path = public, pg_temp as $$
begin
  perform 1 from public.species_records where id = p_id and updated_at = p_expected for update;
  if not found then
    raise exception 'Species record changed' using errcode = '40001';
  end if;
  if p_record is not null then
    if p_record->>'id' is distinct from p_id then raise exception 'Species mismatch'; end if;
    update public.species_records set record = p_record, updated_at = (p_record->>'updatedAt')::timestamptz
      where id = p_id;
  end if;
  if jsonb_array_length(p_rows) > 0 then
    if exists (select 1 from jsonb_array_elements(p_rows) row_data where row_data->>'species_id' is distinct from p_id)
      then raise exception 'Listing species mismatch'; end if;
    perform public.import_reviewed_market_evidence(p_rows);
  end if;
end;
$$;
revoke all on function public.save_combined_species_research(text,timestamptz,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.save_combined_species_research(text,timestamptz,jsonb,jsonb) to service_role;
