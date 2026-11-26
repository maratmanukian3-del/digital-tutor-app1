export function accountCacheKey(key: string, userId: string | null) {
  return userId ? `${key}:${userId}` : key;
}

export function mergeCloudValue<T>(initial: T, remote: unknown, fallback: T): T {
  if (!remote || typeof remote !== "object" || Array.isArray(remote)) return fallback;
  return { ...initial, ...remote } as T;
}
