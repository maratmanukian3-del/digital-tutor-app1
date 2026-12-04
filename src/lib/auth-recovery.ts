export type ParsedRecoveryParams = {
  hasError: boolean;
  errorCode: string;
  tokenHash: string;
  code: string;
  type: string;
  accessToken: string;
  refreshToken: string;
  hasRecoverySignal: boolean;
  fingerprint: string;
};

export function parseRecoveryParams(
  search: string,
  hash: string,
  pathname = "",
): ParsedRecoveryParams {
  const cleanSearch = search.startsWith("?") ? search.slice(1) : search;
  const cleanHash = hash.startsWith("#") ? hash.slice(1) : hash;
  const searchParams = new URLSearchParams(cleanSearch);
  const hashParams = new URLSearchParams(cleanHash);

  const errorCode =
    searchParams.get("error_code") ||
    hashParams.get("error_code") ||
    searchParams.get("error") ||
    hashParams.get("error") ||
    "";
  const hasError = Boolean(errorCode);
  const tokenHash = searchParams.get("token_hash") || "";
  const code = searchParams.get("code") || "";
  const type = searchParams.get("type") || hashParams.get("type") || "";
  const accessToken = hashParams.get("access_token") || "";
  const refreshToken = hashParams.get("refresh_token") || "";

  const isRecoveryType = type === "recovery";
  const isResetPath = pathname === "/reset-password";
  const hasToken = Boolean(tokenHash || code || (accessToken && refreshToken));

  const hasRecoverySignal = isRecoveryType || (isResetPath && hasToken);
  const fingerprint = `${type}|${tokenHash}|${code}|${accessToken ? "at" : ""}`;

  return {
    hasError,
    errorCode,
    tokenHash,
    code,
    type,
    accessToken,
    refreshToken,
    hasRecoverySignal,
    fingerprint,
  };
}

export function buildResetNavigationOptions(
  search: string,
  hash: string,
): {
  to: "/reset-password";
  search: Record<string, string>;
  hash?: string;
  replace: true;
} {
  const cleanSearch = search.startsWith("?") ? search.slice(1) : search;
  const cleanHash = hash.startsWith("#") ? hash.slice(1) : hash;
  const searchObj: Record<string, string> = {};
  for (const [k, v] of new URLSearchParams(cleanSearch).entries()) {
    searchObj[k] = v;
  }
  return {
    to: "/reset-password",
    search: searchObj,
    ...(cleanHash ? { hash: cleanHash } : {}),
    replace: true,
  };
}
