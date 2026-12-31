"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError, wellnessApi } from "@/services/wellnessApi";
import {
  DailyLog,
  Goal,
  Member,
  PartnerAlert,
  Routine,
  SessionSummary,
  WorkspaceStatus,
} from "@/types/wellnessTypes";

export function useUserWorkspace(enabled: boolean) {
  const [workspace, setWorkspace] = useState<WorkspaceStatus | null>(null);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [alerts, setAlerts] = useState<PartnerAlert[]>([]);
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [unauthorized, setUnauthorized] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(
    async (silent = false) => {
      if (!enabled) return;
      if (silent) setSyncing(true);
      try {
        const ws = await wellnessApi.getMyWorkspace();
        setWorkspace(ws);
        setUnauthorized(false);

        if (!ws.linked || !ws.session) {
          setSummary(null);
          setError(null);
          return;
        }

        const code = ws.session.code;
        const [sumData, goalsData, routinesData, alertsData, logsData] =
          await Promise.all([
            wellnessApi.getSummary(code),
            wellnessApi.listGoals(code),
            wellnessApi.listRoutines(code),
            wellnessApi.listAlerts(code),
            wellnessApi.listLogs(code, 21),
          ]);
        setSummary(sumData);
        setGoals(goalsData);
        setRoutines(routinesData);
        setAlerts(alertsData);
        setLogs(logsData);
        setError(null);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          setUnauthorized(true);
        } else if (!silent) {
          setError(
            err instanceof Error ? err.message : "No se pudo cargar tu tablero."
          );
        }
      } finally {
        setLoading(false);
        setSyncing(false);
      }
    },
    [enabled]
  );

  useEffect(() => {
    if (!enabled) return;
    loadAll(false);

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        loadAll(true);
      }
    }, 5000);

    const handleFocus = () => loadAll(true);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        loadAll(true);
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [enabled, loadAll]);

  const members: Member[] = summary?.session.members || [];
  const activeMember = workspace?.member || null;
  const activeMemberId = activeMember?.id ?? null;
  const code = workspace?.session?.code || "";

  const partnerAlerts = useMemo(
    () =>
      alerts.filter(
        (a) =>
          activeMemberId !== null && a.notify_member_id === activeMemberId
      ),
    [alerts, activeMemberId]
  );

  const updateLogInList = useCallback((updated: DailyLog) => {
    setLogs((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
  }, []);

  return {
    workspace,
    code,
    summary,
    goals,
    routines,
    logs,
    members,
    activeMember,
    activeMemberId,
    partnerAlerts,
    loading,
    syncing,
    unauthorized,
    error,
    setError,
    loadAll,
    updateLogInList,
  };
}
