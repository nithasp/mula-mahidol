// GraphQL hands an omitted nullable field over as null, which the shared zod filters read as a value;
// dropping nulls makes "not given" mean the same thing on both APIs
export function withoutNulls(input: Record<string, unknown> | null | undefined): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(input ?? {}).filter(([, value]) => value !== null && value !== undefined),
  );
}
