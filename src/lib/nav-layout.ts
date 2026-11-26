export const MOBILE_PRIMARY_ROUTES = ["/dashboard", "/students", "/finances", "/schedule"] as const;

export function partitionMobileNavItems<T extends { to: string }>(
  items: readonly T[],
): { primary: T[]; overflow: T[] } {
  const primarySet = new Set<string>(MOBILE_PRIMARY_ROUTES);
  const primary: T[] = [];
  const overflow: T[] = [];
  for (const item of items) {
    if (primarySet.has(item.to)) primary.push(item);
    else overflow.push(item);
  }
  return { primary, overflow };
}
