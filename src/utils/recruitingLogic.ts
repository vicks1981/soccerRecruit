import type { Division } from '../types/program';
import type { IdCamp } from '../types/recruiting';

export const NCAA_2029_DIRECT_CONTACT_DATE = '2027-06-15';

export function isPreContactRestricted(
  division: Division,
  isoDate: string
): boolean {
  if (division === 'D3') return false;
  return isoDate < NCAA_2029_DIRECT_CONTACT_DATE;
}

export function mergeCampsWithSeed(
  savedCamps: IdCamp[],
  seedCamps: IdCamp[]
): IdCamp[] {
  const savedById = new Map(savedCamps.map((c) => [c.id, c]));
  const merged = seedCamps.map((seed) =>
    savedById.has(seed.id) ? savedById.get(seed.id)! : seed
  );
  const customOnly = savedCamps.filter(
    (c) => !seedCamps.some((seed) => seed.id === c.id)
  );
  return [...merged, ...customOnly].sort((a, b) =>
    a.startDate.localeCompare(b.startDate)
  );
}
