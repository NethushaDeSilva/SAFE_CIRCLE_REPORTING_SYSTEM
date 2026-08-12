// Turns Firebase error codes into wording a user can act on.
// Firebase throws things like "Firebase: Error (auth/email-already-in-use)."
// which tells the user nothing useful and looks broken.

const MESSAGES = {
  // Authentication
  "auth/email-already-in-use": "An account with this email already exists. Try signing in instead.",
  "auth/invalid-email": "That email address does not look valid.",
  "auth/weak-password": "Password is too weak. Use at least 6 characters.",
  "auth/missing-password": "Please enter a password.",
  "auth/invalid-credential": "Incorrect email or password.",
  "auth/wrong-password": "Incorrect email or password.",
  "auth/user-not-found": "Incorrect email or password.",
  "auth/user-disabled": "This account has been disabled. Contact an administrator.",
  "auth/too-many-requests": "Too many failed attempts. Please wait a few minutes and try again.",
  "auth/network-request-failed": "Cannot reach the server. Check your internet connection.",
  "auth/requires-recent-login": "Please sign in again before making this change.",
  "auth/operation-not-allowed": "This sign-in method is not enabled for the project.",

  // Firestore
  "permission-denied": "You do not have permission to do that.",
  unauthenticated: "Your session has expired. Please sign in again.",
  unavailable: "Cannot reach the database. Check your internet connection.",
  "not-found": "That record no longer exists.",
  "already-exists": "That record already exists.",
  "deadline-exceeded": "The request took too long. Please try again.",
  cancelled: "The request was cancelled. Please try again.",
  "resource-exhausted": "The service is busy right now. Please try again shortly.",
};

/**
 * @param {unknown} error    the caught error
 * @param {string}  fallback shown when the error is not one we recognise
 */
export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  const code = error?.code;

  // Errors we throw ourselves (validation) carry no code and are already
  // written for the user, so they are passed straight through.
  if (!code) return error?.message || fallback;

  return MESSAGES[code] || fallback;
}
