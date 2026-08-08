import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { auth } from "../firebaseAuth";
import { buildFallbackProfile } from "../utils/userProfiles";

/**
 * Subscribes to the users collection.
 *
 * Only admins and dispatchers can list users (see firestore.rules), so a
 * permission error here is an expected outcome for other roles rather than a
 * failure — the hook degrades to showing just the signed-in user instead of
 * leaving the screen empty.
 */
export function useUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "users"),
      (snapshot) => {
        const nextUsers = snapshot.docs.map((document) => ({
          id: document.id,
          uid: document.id,
          ...document.data(),
        }));

        nextUsers.sort((a, b) =>
          (a.fullName || a.email || "").localeCompare(b.fullName || b.email || "")
        );

        setUsers(nextUsers);
        setError("");
        setLoading(false);
      },
      (snapshotError) => {
        console.error("Unable to stream users:", snapshotError);
        const currentUser = auth.currentUser;
        setUsers(currentUser ? [buildFallbackProfile(currentUser)] : []);
        setError(
          snapshotError?.code === "permission-denied"
            ? "You do not have permission to view the full user list."
            : "Could not load user data. Check your connection and try again."
        );
        setLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  const dispatchers = useMemo(
    () => users.filter((user) => user.role === "dispatcher" && user.status !== "Inactive"),
    [users]
  );

  return { dispatchers, error, loading, users };
}
