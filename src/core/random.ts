export function randInt(min: number, max: number): number {
  const low = Math.ceil(Math.min(min, max));
  const high = Math.floor(Math.max(min, max));
  return Math.floor(Math.random() * (high - low + 1)) + low;
}

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/**
 * Generates `count` unique integers including `correct`, clamped within [min, max].
 * Prefers nearby distractors when the range is large so choices feel thoughtfully designed.
 */
export function pickNumericOptions(
  correct: number,
  min: number,
  max: number,
  count = 4,
): number[] {
  const low = Math.min(min, correct);
  const high = Math.max(max, correct);
  const available = high - low + 1;
  const target = Math.min(count, available);

  const selected = new Set<number>([correct]);
  const nearRadius = Math.max(3, Math.floor(available / 3));

  let attempts = 0;
  while (selected.size < target && attempts < 100) {
    attempts++;
    const useNear = attempts < 40;
    const candidate = useNear
      ? randInt(Math.max(low, correct - nearRadius), Math.min(high, correct + nearRadius))
      : randInt(low, high);
    selected.add(candidate);
  }

  // Fallback sweep guarantees exact target size even for tight ranges.
  for (let n = low; selected.size < target && n <= high; n++) {
    selected.add(n);
  }

  return shuffle([...selected]);
}
