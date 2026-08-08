import { initializeApp } from "firebase/app";

/*
 * Firebase configuration is read from environment variables rather than being
 * committed. Vite only exposes variables prefixed with `VITE_` to client code,
 * and inlines them at build time — so `.env` stays out of version control and
 * the deployed bundle carries no checked-in credentials.
 *
 * These values are not secrets in the cryptographic sense (any browser client
 * can read them), which is exactly why Firestore security rules, not config
 * secrecy, are what actually protect the data. See firestore.rules.
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Fail loudly at startup instead of producing confusing auth errors later.
const missingKeys = Object.entries(firebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missingKeys.length > 0) {
  throw new Error(
    `Missing Firebase environment variables: ${missingKeys.join(", ")}. ` +
      "Copy .env.example to .env and fill in the values from your Firebase console."
  );
}

export const app = initializeApp(firebaseConfig);

/*
 * A second Firebase app instance with its own auth session. Creating a user
 * with the primary instance would sign the current admin out and swap the
 * session to the new account, so admin-created users are provisioned here.
 */
export const secondaryApp = initializeApp(firebaseConfig, "SafeCircleSecondary");
