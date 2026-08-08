import { useCallback, useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase";
import {
  isActiveIncident,
  isHighPriority,
  sortNewestFirst,
  sortPriorityFirst,
} from "../utils/formatters";

/**
 * Subscribes to the Incidents collection.
 *
 * Uses Firestore's `onSnapshot` rather than repeated `getDocs` calls: the
 * listener holds an open channel, so the server pushes changes the moment they
 * happen. A dispatcher assigning an incident appears on the reporter's screen
 * immediately instead of up to a polling interval later, and the app stops
 * spending a full collection read every few seconds per open tab.
 *
 * The returned unsubscribe function is the effect's cleanup, which is what
 * stops the listener leaking when the component unmounts or the filter changes.
 *
 * @param {object}  options
 * @param {string}  [options.reporterId]     Restrict to one reporter's own reports.
 * @param {string}  [options.assignedUserId] Restrict to incidents assigned to a responder.
 * @param {boolean} [options.activeOnly]     Exclude resolved/closed incidents.
 * @param {boolean} [options.priorityFirst]  Sort by priority instead of recency.
 */
export function useIncidents(options = {}) {
  const {
    reporterId,
    assignedUserId,
    activeOnly = false,
    priorityFirst = false,
  } = options;

  /*
   * Callers pass `reporterId: user?.uid`, which is undefined for the first
   * render or two while Firebase restores the session. Without this check the
   * hook would build an unfiltered query and ask for every incident in the
   * system — which security rules correctly deny for a reporter, surfacing a
   * spurious "permission denied" error before the real query ever runs.
   * Distinguishing "not scoped" from "scoped but not resolved yet" is what
   * `in` gives us here.
   */
  const scopedByReporter = "reporterId" in options;
  const scopedByAssignee = "assignedUserId" in options;
  const waitingForUserId =
    (scopedByReporter && !reporterId) || (scopedByAssignee && !assignedUserId);

  /*
   * `queryKey` identifies which query the currently held data belongs to. It is
   * stored alongside the results so `loading` can be derived rather than set
   * from inside the effect — setting it there would queue an extra render pass
   * on every subscription change.
   */
  const queryKey = `${reporterId || ""}|${assignedUserId || ""}`;

  const [snapshotState, setSnapshotState] = useState({
    key: null,
    incidents: [],
    error: "",
  });

  const { incidents, error } = snapshotState;
  const loading = waitingForUserId || snapshotState.key !== queryKey;

  useEffect(() => {
    if (waitingForUserId) return undefined;

    const constraints = [];
    if (reporterId) constraints.push(where("reporterId", "==", reporterId));
    if (assignedUserId) constraints.push(where("assignedUserId", "==", assignedUserId));

    const incidentQuery = constraints.length
      ? query(collection(db, "Incidents"), ...constraints)
      : collection(db, "Incidents");

    const unsubscribe = onSnapshot(
      incidentQuery,
      (snapshot) => {
        setSnapshotState({
          key: queryKey,
          incidents: snapshot.docs.map((document) => ({ id: document.id, ...document.data() })),
          error: "",
        });
      },
      (snapshotError) => {
        console.error("Unable to load incidents:", snapshotError);
        setSnapshotState({
          key: queryKey,
          incidents: [],
          error:
            snapshotError?.code === "permission-denied"
              ? "You do not have permission to view these incidents."
              : "Could not load incident data. Check your connection and try again.",
        });
      }
    );

    return unsubscribe;
  }, [assignedUserId, queryKey, reporterId, waitingForUserId]);

  /*
   * Applies a local change straight away so a button press feels instant. The
   * snapshot listener overwrites this with the authoritative server state a
   * moment later, so an update that fails server-side simply reverts.
   */
  const patchIncident = useCallback((incidentId, updates) => {
    setSnapshotState((current) => ({
      ...current,
      incidents: current.incidents.map((incident) =>
        incident.id === incidentId
          ? { ...incident, ...(typeof updates === "function" ? updates(incident) : updates) }
          : incident
      ),
    }));
  }, []);

  const filteredIncidents = useMemo(() => {
    return incidents
      .filter((incident) => (activeOnly ? isActiveIncident(incident) : true))
      .sort(priorityFirst ? sortPriorityFirst : sortNewestFirst);
  }, [activeOnly, incidents, priorityFirst]);

  const stats = useMemo(() => {
    const active = filteredIncidents.filter(isActiveIncident);
    const notAssigned = active.filter(
      (incident) =>
        !incident.assignedUserId &&
        ["notAssigned", "Open"].includes(incident.status || "notAssigned")
    );

    return {
      total: filteredIncidents.length,
      active: active.length,
      notAssigned: notAssigned.length,
      inProgress: filteredIncidents.filter((incident) => incident.status === "In Progress").length,
      resolved: filteredIncidents.filter((incident) =>
        ["Resolved", "Closed"].includes(incident.status)
      ).length,
      highPriority: filteredIncidents.filter(isHighPriority).length,
    };
  }, [filteredIncidents]);

  /*
   * Kept so existing callers keep working. With a live listener there is
   * nothing to refetch — the subscription is already current — so this
   * resolves immediately with the latest data.
   */
  const refreshIncidents = useCallback(async () => filteredIncidents, [filteredIncidents]);

  return { incidents: filteredIncidents, loading, error, patchIncident, refreshIncidents, stats };
}
