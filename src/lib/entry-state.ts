export const RETURNING_ACCOUNT_KEY = "digital-tutor.returning-account";

export function entryState({
  ready,
  returning,
  signedIn,
  askPassword,
  unlocked,
}: {
  ready: boolean;
  returning: boolean;
  signedIn: boolean;
  askPassword: boolean;
  unlocked: boolean;
}) {
  if (!ready) return "loading";
  if (signedIn && (!askPassword || unlocked)) return "dashboard";
  return returning || signedIn ? "signin" : "landing";
}
