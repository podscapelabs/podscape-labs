import { registryBatches, type RegistrySubject } from "./registry";

type Batch = ReturnType<typeof registryBatches> extends Generator<infer T> ? T : never;
type InsertMissing = (rows: Batch) => Promise<void>;

// The caller must be a trusted server process. Insert missing definitions only:
// never overwrite enabled state, reward adjustments or historical definitions.
export async function syncAchievementRegistry(
  subjects: Iterable<RegistrySubject>,
  insertMissing: InsertMissing,
): Promise<{ processed: number; batches: number }> {
  let processed = 0;
  let batches = 0;
  for (const rows of registryBatches(subjects)) {
    await insertMissing(rows);
    processed += rows.length;
    batches++;
  }
  return { processed, batches };
}
