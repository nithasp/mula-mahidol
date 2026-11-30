export const clip = (value: string | null | undefined, max: number): string | null =>
  value ? value.slice(0, max) : null;

// The search box is matched with ILIKE; its own % and _ must not act as wildcards
export const likePattern = (term: string): string => `%${term.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;

export const round = (value: number, digits = 2): number => {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
};
