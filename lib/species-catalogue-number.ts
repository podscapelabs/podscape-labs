import type {SpeciesRecord} from "../data/species";

type CatalogueEntry = Pick<SpeciesRecord, "catalogueNumber">;

export function nextCatalogueNumber(records: readonly CatalogueEntry[], group: string) {
  const prefix = group === "springtail" ? "PL-ST-" : "PL-SP-";
  let highest = 0;
  for (const {catalogueNumber} of records) {
    if (!catalogueNumber?.startsWith(prefix)) continue;
    const suffix = catalogueNumber.slice(prefix.length);
    if (/^\d+$/.test(suffix)) highest = Math.max(highest, Number(suffix));
  }
  return prefix + String(highest + 1).padStart(2, "0");
}

export function catalogueNumberForSave(records: readonly CatalogueEntry[], current: SpeciesRecord, group: string) {
  const format = group === "springtail" ? /^PL-ST-\d{2,}$/ : /^PL-SP-\d{2,}$/;
  if ((current.organismGroup || "isopod") !== group ||
      (current.status === "draft" && !format.test(current.catalogueNumber))) {
    return nextCatalogueNumber(records, group);
  }
  return current.catalogueNumber;
}
