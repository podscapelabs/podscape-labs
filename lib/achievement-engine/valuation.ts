export type ColonyValueInput = { speciesId: string; quantity: number };
export type PriceEvidence = { speciesId: string; cadPerPod: number; vendors: number; listings: number; observedAt: string };
export type ValueMetric = { familyKey: string; subjectId: string; observed: number };

// Inputs must originate from the trusted server pricing pipeline, never a client payload.
// Require moderate evidence at minimum; do not award aggregate milestones from partial coverage.
export function valuationMetrics(colonies: readonly ColonyValueInput[], evidence: readonly PriceEvidence[], now = Date.now()): ValueMetric[] {
 const prices = new Map<string, PriceEvidence>();
 for (const p of evidence) {
  const date = Date.parse(p.observedAt);
  if (!Number.isFinite(date) || date > now || now-date > 30*86400000 ||
      !Number.isFinite(p.cadPerPod) || p.cadPerPod <= 0 || p.vendors < 3 || p.listings < 5) continue;
  const old = prices.get(p.speciesId);
  if (!old || date > Date.parse(old.observedAt)) prices.set(p.speciesId,p);
 }
 const sums = new Map<string,number>(), maxima = new Map<string,number>(), missing = new Set<string>();
 for (const c of colonies) {
  const p = prices.get(c.speciesId);
  const value = p ? Math.round(p.cadPerPod*c.quantity*100) : NaN;
  if (!Number.isSafeInteger(c.quantity) || c.quantity <= 0 || !Number.isSafeInteger(value) || value <= 0) { missing.add(c.speciesId); continue; }
  const sum = (sums.get(c.speciesId) ?? 0)+value;
  if (!Number.isSafeInteger(sum)) { missing.add(c.speciesId); continue; }
  sums.set(c.speciesId,sum);
  maxima.set(c.speciesId,Math.max(maxima.get(c.speciesId)??0,value));
 }
 const result: ValueMetric[] = [];
 let total=0;
 for (const [speciesId,value] of sums) {
  if (missing.has(speciesId)) continue;
  result.push({familyKey:"species_value_cad_cents",subjectId:speciesId,observed:value},
    {familyKey:"species_colony_value_cad_cents",subjectId:speciesId,observed:maxima.get(speciesId)!});
  total+=value;
 }
 if (!missing.size && total>0 && Number.isSafeInteger(total)) result.push({familyKey:"collection_value_cad_cents",subjectId:"account",observed:total});
 return result;
}
