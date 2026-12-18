export const SESSION_USER_HEADER = "X-Remindme-User";
export const SESSION_CHANGED_KEY = "remindme.auth.changed";
export const SESSION_ENDED_EVENT = "remindme.auth.ended";
export const PENDING_SIGN_OUT = "remindme.auth.pending-sign-out";

/** This is a precondition, never a source of ownership; the verified session stays authoritative. */
export function matchesSessionUser(actual: string, expected: string | null, required = false) {
  return expected === null ? !required : expected === actual;
}
