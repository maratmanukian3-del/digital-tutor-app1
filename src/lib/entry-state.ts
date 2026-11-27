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

export function canRevealLandingOnEntry({
  entry,
  signedIn,
}: {
  entry: ReturnType<typeof entryState>;
  signedIn: boolean;
}) {
  return entry === "signin" && !signedIn;
}

export function shouldRenderLanding({
  entry,
  signedIn,
  showLanding,
}: {
  entry: ReturnType<typeof entryState>;
  signedIn: boolean;
  showLanding: boolean;
}) {
  if (entry === "landing") return true;
  return showLanding && canRevealLandingOnEntry({ entry, signedIn });
}
