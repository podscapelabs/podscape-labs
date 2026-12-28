-- Allocate in the same transaction as the record write so concurrent drafts cannot collide.
create or replace function public.assign_species_catalogue_number()
returns trigger language plpgsql set search_path = pg_catalog, public as $$
declare
  grp text := coalesce(new.record->>'organismGroup', 'isopod');
  prefix text := case when grp = 'springtail' then 'PL-ST-' else 'PL-SP-' end;
  pattern text := '^' || prefix || '([0-9]+)$';
  suffix text;
begin
  if new.record->>'kind' is distinct from 'species' then return new; end if;
  if tg_op = 'INSERT' and new.record->>'status' is distinct from 'draft' then return new; end if;
  if tg_op = 'UPDATE' then
    if coalesce(old.record->>'organismGroup', 'isopod') = grp
       and (old.record->>'status' is distinct from 'draft'
            or coalesce(old.record->>'catalogueNumber', '') ~ ('^' || prefix || '[0-9]{2,}$')) then
      return new;
    end if;
  end if;
  perform pg_advisory_xact_lock(hashtext('podscape.catalogue'), hashtext(prefix));
  select (coalesce(max(substring(record->>'catalogueNumber' from pattern)::numeric), 0) + 1)::text
    into suffix from public.species_records;
  new.record := jsonb_set(new.record, '{catalogueNumber}', to_jsonb(prefix || lpad(suffix, greatest(2, length(suffix)), '0')));
  return new;
end;
$$;

create trigger assign_species_catalogue_number
before insert or update of record on public.species_records
for each row execute function public.assign_species_catalogue_number();
