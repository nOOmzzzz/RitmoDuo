"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { wellnessApi } from "@/services/wellnessApi";
import {
  DailyLog,
  Goal,
  Member,
  PartnerAlert,
  Routine,
  SessionSummary,
} from "@/types/wellnessTypes";

export function useSessionDashboard(code: string) {
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [alerts, setAlerts] = useState<PartnerAlert[]>([]);
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [activeMemberId, setActiveMemberId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(
    async (silent = false) => {
      if (!code) return;
      if (silent) setSyncing(true);
      try {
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

        const stored = localStorage.getItem(`ritmoduo_member_${code}`);
        const sessionMembers = sumData.session.members;
        if (stored && sessionMembers.some((m) => m.id === Number(stored))) {
          setActiveMemberId((prev) => prev ?? Number(stored));
        } else if (sessionMembers.length > 0) {
          setActiveMemberId((prev) =>
            prev && sessionMembers.some((m) => m.id === prev)
              ? prev
              : sessionMembers[0].id
          );
        }
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof Error ? err.message : "No se pudo cargar la sesión."
          );
        }
      } finally {
        setLoading(false);
        setSyncing(false);
      }
    },
    [code]
  );

  useEffect(() => {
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
  }, [loadAll]);

  const members: Member[] = summary?.session.members || [];
  const activeMember = members.find((m) => m.id === activeMemberId) || null;

  const selectActiveMember = useCallback(
    (id: number) => {
      setActiveMemberId(id);
      localStorage.setItem(`ritmoduo_member_${code}`, String(id));
    },
    [code]
  );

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
    error,
    setError,
    loadAll,
    selectActiveMember,
    updateLogInList,
  };
}
