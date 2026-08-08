/*
 * Fallback profile used when a signed-in user has no /users document yet.
 *
 * The role is deliberately hardcoded to "reporter" rather than inferred from
 * the email address. Firebase Auth allows open self-registration, so treating
 * an address like "admin@..." as proof of an admin role would let anyone grant
 * themselves administrator rights just by choosing that email at sign-up.
 *
 * Roles are assigned by an admin and stored on the user document; firestore.rules
 * enforces the same rule server-side, so a tampered client gains nothing.
 */
export function buildFallbackProfile(user) {
  return {
    uid: user.uid,
    id: user.uid,
    email: user.email,
    fullName: user.displayName || user.email?.split("@")[0] || "User",
    role: "reporter",
    status: "Active",
    profileSource: "auth-fallback",
  };
}
