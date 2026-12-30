"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  BellRing,
  CalendarDays,
  CalendarRange,
  Check,
  CheckCircle2,
  Copy,
  Dumbbell,
  Flame,
  HeartHandshake,
  LogOut,
  Plus,
  RefreshCw,
  Scale,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  Trophy,
  UserPlus,
  Utensils,
} from "lucide-react";
import {
  api,
  CategoryType,
  DailyLog,
  FrequencyType,
  Goal,
  Member,
  PartnerAlert,
  Routine,
  SessionSummary,
} from "@/lib/api";

const WEEKDAY_CHIPS = [
  { id: 0, short: "L", label: "Lun" },
  { id: 1, short: "M", label: "Mar" },
  { id: 2, short: "X", label: "Mié" },
  { id: 3, short: "J", label: "Jue" },
  { id: 4, short: "V", label: "Vie" },
  { id: 5, short: "S", label: "Sáb" },
  { id: 6, short: "D", label: "Dom" },
];

const CATEGORY_META: Record<
  CategoryType,
  {
    label: string;
    placeholder: string;
    defaultUnit: string;
    valueLabel: string;
    badge: string;
    icon: typeof Dumbbell;
  }
> = {
  exercise: {
    label: "Ejercicio",
    placeholder: "Ej. Corrí 5 km o rutina de fuerza",
    defaultUnit: "min",
    valueLabel: "Duración / Cantidad",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: Dumbbell,
  },
  nutrition: {
    label: "Comida",
    placeholder: "Ej. Pollo con arroz y ensalada",
    defaultUnit: "kcal",
    valueLabel: "Cantidad (kcal / g)",
    badge: "bg-orange-50 text-orange-700 border-orange-200",
    icon: Utensils,
  },
  weight: {
    label: "Peso",
    placeholder: "Ej. Pesaje matutino",
    defaultUnit: "kg",
    valueLabel: "Peso registrado",
    badge: "bg-sky-50 text-sky-700 border-sky-200",
    icon: Scale,
  },
  habit: {
    label: "Hábito",
    placeholder: "Ej. 2.5L de agua o 8h de sueño",
    defaultUnit: "vasos",
    valueLabel: "Cantidad",
    badge: "bg-zinc-100 text-zinc-700 border-zinc-200",
    icon: CheckCircle2,
  },
};

const FREQUENCY_LABEL: Record<FrequencyType, string> = {
  daily: "Diario",
  weekly: "Semanal",
  milestone: "Meta",
};

function todayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

function formatDateHeading(iso: string, today: string) {
  if (iso === today) return "Hoy";
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "short",
  });
}

function shortDayLetter(iso: string) {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString("es-ES", { weekday: "narrow" }).toUpperCase();
}

export default function SessionDashboardPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const code = (params?.code || "").toUpperCase();

  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [alerts, setAlerts] = useState<PartnerAlert[]>([]);
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [activeMemberId, setActiveMemberId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Quick join for 2nd partner
  const [partnerName, setPartnerName] = useState("");
  const [joiningPartner, setJoiningPartner] = useState(false);

  // Daily log form
  const [logCategory, setLogCategory] = useState<CategoryType>("exercise");
  const [logTitle, setLogTitle] = useState("");
  const [logValue, setLogValue] = useState("");
  const [logUnit, setLogUnit] = useState("min");
  const [logDate, setLogDate] = useState(todayISO());
  const [logGoalId, setLogGoalId] = useState<string>("");
  const [logNotes, setLogNotes] = useState("");
  const [submittingLog, setSubmittingLog] = useState(false);

  // Goal form
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [goalCategory, setGoalCategory] = useState<CategoryType>("exercise");
  const [goalScope, setGoalScope] = useState<"shared" | "personal">("shared");
  const [goalTitle, setGoalTitle] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalUnit, setGoalUnit] = useState("min");
  const [goalFrequency, setGoalFrequency] = useState<FrequencyType>("daily");
  const [submittingGoal, setSubmittingGoal] = useState(false);

  // Routine form
  const [showRoutineForm, setShowRoutineForm] = useState(false);
  const [routineCategory, setRoutineCategory] = useState<CategoryType>("exercise");
  const [routineScope, setRoutineScope] = useState<"shared" | "personal">("shared");
  const [routineTitle, setRoutineTitle] = useState("");
  const [routineDays, setRoutineDays] = useState<number[]>([0, 2, 4]);
  const [routineTarget, setRoutineTarget] = useState("");
  const [routineUnit, setRoutineUnit] = useState("min");
  const [submittingRoutine, setSubmittingRoutine] = useState(false);
  const [completingRoutineId, setCompletingRoutineId] = useState<number | null>(null);

  // Session period editor
  const [editingDates, setEditingDates] = useState(false);
  const [editStartDate, setEditStartDate] = useState("");
  const [editEndDate, setEditEndDate] = useState("");
  const [savingDates, setSavingDates] = useState(false);

  // Feed filters
  const [filterMember, setFilterMember] = useState<number | "all">("all");
  const [filterCategory, setFilterCategory] = useState<CategoryType | "all">("all");

  const loadAll = useCallback(
    async (silent = false) => {
      if (!code) return;
      if (silent) setSyncing(true);
      try {
        const [sumData, goalsData, routinesData, alertsData, logsData] =
          await Promise.all([
            api.getSummary(code),
            api.listGoals(code),
            api.listRoutines(code),
            api.listAlerts(code),
            api.listLogs(code, 21),
          ]);
        setSummary(sumData);
        setGoals(goalsData);
        setRoutines(routinesData);
        setAlerts(alertsData);
        setLogs(logsData);
        setError(null);

        const stored = localStorage.getItem(`ritmoduo_member_${code}`);
        const members = sumData.session.members;
        if (stored && members.some((m) => m.id === Number(stored))) {
          setActiveMemberId((prev) => prev ?? Number(stored));
        } else if (members.length > 0) {
          setActiveMemberId((prev) =>
            prev && members.some((m) => m.id === prev) ? prev : members[0].id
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

  function selectActiveMember(id: number) {
    setActiveMemberId(id);
    localStorage.setItem(`ritmoduo_member_${code}`, String(id));
  }

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  }

  async function handleJoinPartner(e: React.FormEvent) {
    e.preventDefault();
    if (!partnerName.trim()) return;
    setJoiningPartner(true);
    try {
      const res = await api.joinSession(code, {
        member_name: partnerName.trim(),
      });
      setPartnerName("");
      selectActiveMember(res.member.id);
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo agregar al integrante."
      );
    } finally {
      setJoiningPartner(false);
    }
  }

  async function handleCreateLog(e: React.FormEvent) {
    e.preventDefault();
    if (!activeMemberId || !logTitle.trim()) return;
    setSubmittingLog(true);
    setError(null);
    try {
      await api.createLog(code, {
        member_id: activeMemberId,
        goal_id: logGoalId ? Number(logGoalId) : null,
        log_date: logDate,
        category: logCategory,
        title: logTitle.trim(),
        value: logValue ? Number(logValue) : null,
        unit: logUnit.trim() || null,
        notes: logNotes.trim() || null,
      });
      setLogTitle("");
      setLogValue("");
      setLogNotes("");
      setLogGoalId("");
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al guardar el registro."
      );
    } finally {
      setSubmittingLog(false);
    }
  }

  async function handleCreateGoal(e: React.FormEvent) {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    setSubmittingGoal(true);
    setError(null);
    try {
      await api.createGoal(code, {
        member_id: goalScope === "personal" ? activeMemberId : null,
        category: goalCategory,
        title: goalTitle.trim(),
        target_value: goalTarget ? Number(goalTarget) : null,
        unit: goalUnit.trim() || null,
        frequency: goalFrequency,
      });
      setGoalTitle("");
      setGoalTarget("");
      setShowGoalForm(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear objetivo.");
    } finally {
      setSubmittingGoal(false);
    }
  }

  async function handleDeleteGoal(goalId: number) {
    try {
      await api.deleteGoal(code, goalId);
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo eliminar el objetivo."
      );
    }
  }

  async function handleCheer(logId: number) {
    try {
      const updated = await api.cheerLog(code, logId);
      setLogs((prev) => prev.map((l) => (l.id === logId ? updated : l)));
    } catch {
      // ignore transient error
    }
  }

  async function handleDeleteLog(logId: number) {
    try {
      await api.deleteLog(code, logId);
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo eliminar el registro."
      );
    }
  }

  function toggleRoutineDay(dayId: number) {
    setRoutineDays((prev) =>
      prev.includes(dayId)
        ? prev.filter((d) => d !== dayId)
        : [...prev, dayId].sort((a, b) => a - b)
    );
  }

  async function handleCreateRoutine(e: React.FormEvent) {
    e.preventDefault();
    if (!routineTitle.trim() || routineDays.length === 0) {
      setError("Escribe el nombre de la rutina y selecciona al menos un día.");
      return;
    }
    setSubmittingRoutine(true);
    setError(null);
    try {
      await api.createRoutine(code, {
        member_id: routineScope === "personal" ? activeMemberId : null,
        category: routineCategory,
        title: routineTitle.trim(),
        days_of_week: routineDays,
        target_value: routineTarget ? Number(routineTarget) : null,
        unit: routineUnit.trim() || null,
      });
      setRoutineTitle("");
      setRoutineTarget("");
      setShowRoutineForm(false);
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo crear la rutina."
      );
    } finally {
      setSubmittingRoutine(false);
    }
  }

  async function handleDeleteRoutine(routineId: number) {
    try {
      await api.deleteRoutine(code, routineId);
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo eliminar la rutina."
      );
    }
  }

  async function handleQuickCompleteRoutine(routine: Routine) {
    if (!activeMemberId) return;
    setCompletingRoutineId(routine.id);
    setError(null);
    try {
      await api.createLog(code, {
        member_id: activeMemberId,
        goal_id: null,
        routine_id: routine.id,
        log_date: summary?.today || todayISO(),
        category: routine.category,
        title: routine.title,
        value: routine.target_value,
        unit: routine.unit,
        notes: "Completado desde la rutina semanal",
      });
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo marcar la rutina."
      );
    } finally {
      setCompletingRoutineId(null);
    }
  }

  async function handleSaveDates(e: React.FormEvent) {
    e.preventDefault();
    if (!editStartDate || !editEndDate) {
      setError("Selecciona fecha de inicio y fecha de fin.");
      return;
    }
    setSavingDates(true);
    setError(null);
    try {
      await api.updateSession(code, {
        start_date: editStartDate,
        end_date: editEndDate,
      });
      setEditingDates(false);
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudieron guardar las fechas."
      );
    } finally {
      setSavingDates(false);
    }
  }

  function openDateEditor() {
    if (!summary) return;
    setEditStartDate(
      summary.session.start_date || summary.comparison.start_date
    );
    setEditEndDate(summary.session.end_date || summary.comparison.end_date);
    setEditingDates(true);
  }

  const partnerAlerts = useMemo(
    () =>
      alerts.filter(
        (a) =>
          activeMemberId !== null && a.notify_member_id === activeMemberId
      ),
    [alerts, activeMemberId]
  );

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      if (filterMember !== "all" && l.member_id !== filterMember) return false;
      if (filterCategory !== "all" && l.category !== filterCategory)
        return false;
      return true;
    });
  }, [logs, filterMember, filterCategory]);

  const groupedLogs = useMemo(() => {
    const groups: Record<string, DailyLog[]> = {};
    for (const log of filteredLogs) {
      if (!groups[log.log_date]) groups[log.log_date] = [];
      groups[log.log_date].push(log);
    }
    return Object.entries(groups).sort(([a], [b]) => (a < b ? 1 : -1));
  }, [filteredLogs]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F7F8] flex items-center justify-center">
        <div className="w-full max-w-6xl px-6 space-y-4 animate-pulse">
          <div className="h-14 bg-white rounded-xl border border-[#E5E7EB]" />
          <div className="h-44 bg-white rounded-xl border border-[#E5E7EB]" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="h-36 bg-white rounded-xl border border-[#E5E7EB]" />
            <div className="h-36 bg-white rounded-xl border border-[#E5E7EB]" />
          </div>
        </div>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="min-h-screen bg-[#F6F7F8] flex flex-col items-center justify-center px-4 text-center space-y-4">
        <p className="text-lg font-semibold text-[#111315]">
          {error || "Sesión no encontrada"}
        </p>
        <button
          onClick={() => router.push("/")}
          className="px-4 py-2 rounded-lg bg-[#111315] text-white text-sm font-medium cursor-pointer"
        >
          Volver al inicio
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F7F8] text-[#111315] pb-16">
      {/* Crisp solid top bar */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo.jpg"
              alt="RitmoDuo"
              className="w-9 h-9 rounded-lg object-cover bg-white border border-[#E5E7EB] shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-semibold text-sm sm:text-base text-[#111315] truncate">
                  {summary.session.name}
                </h1>
                <button
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#F6F7F8] border border-[#E5E7EB] hover:border-[#111315] font-mono text-xs font-semibold text-[#111315] transition cursor-pointer shrink-0"
                  title="Copiar código para compartir"
                >
                  {code}
                  {copied ? (
                    <Check className="w-3 h-3 text-[#00A884]" />
                  ) : (
                    <Copy className="w-3 h-3 text-[#525866]" />
                  )}
                </button>
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-[#00A884]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00A884]" />
                  En vivo
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => loadAll(true)}
              className="p-2 rounded-lg bg-white border border-[#D1D5DB] text-[#525866] hover:text-[#111315] hover:bg-[#F3F4F6] cursor-pointer transition"
              title="Actualizar ahora"
            >
              <RefreshCw
                className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`}
              />
            </button>

            <div className="flex items-center gap-1 bg-[#F3F4F6] rounded-lg p-1">
              {members.map((m) => (
                <button
                  key={m.id}
                  onClick={() => selectActiveMember(m.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                    activeMemberId === m.id
                      ? "bg-[#111315] text-white"
                      : "text-[#525866] hover:text-[#111315]"
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-xs"
                    style={{ backgroundColor: m.avatar_color }}
                  />
                  {m.name}
                </button>
              ))}
            </div>

            <button
              onClick={() => router.push("/")}
              className="p-2 rounded-lg bg-white border border-[#D1D5DB] text-[#525866] hover:text-[#111315] hover:bg-[#F3F4F6] cursor-pointer transition"
              title="Cambiar de espacio"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-5">
        {error && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Partner Alerts Banner */}
        {partnerAlerts.length > 0 && (
          <section className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-amber-950">
                <BellRing className="w-4 h-4 text-amber-600 shrink-0" />
                <h2 className="font-semibold text-sm">
                  Alertas de rutina sobre tu compañero/a ({partnerAlerts.length})
                </h2>
              </div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-amber-800">
                Seguimiento semanal
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {partnerAlerts.map((alert) => {
                const isOverdue = alert.severity === "overdue";
                return (
                  <div
                    key={alert.id}
                    className={`flex items-start gap-2.5 p-3 rounded-lg border text-xs sm:text-sm ${
                      isOverdue
                        ? "bg-red-50 border-red-200 text-red-900"
                        : "bg-white border-amber-200 text-amber-950"
                    }`}
                  >
                    <AlertTriangle
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        isOverdue ? "text-red-600" : "text-amber-600"
                      }`}
                    />
                    <div className="space-y-0.5">
                      <p className="font-semibold leading-snug">
                        {alert.message}
                      </p>
                      <p className="text-xs opacity-80">
                        {isOverdue
                          ? "Día programado sin registro. Escríbele para motivarle."
                          : "Se limpia automáticamente en cuanto suba su registro."}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Period & Duo Comparison */}
        <section className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-semibold text-base text-[#111315] flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#00A884]" />
                  Comparativa del periodo
                </h2>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs px-2 py-0.5 rounded-md bg-[#F6F7F8] text-[#525866] border border-[#E5E7EB]">
                  <CalendarRange className="w-3.5 h-3.5" />
                  {summary.comparison.start_date} a {summary.comparison.end_date}
                </span>
              </div>
              <p className="text-sm font-medium text-[#111315]">
                {summary.comparison.headline}
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                editingDates ? setEditingDates(false) : openDateEditor()
              }
              className="px-3 py-1.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-semibold text-[#111315] transition cursor-pointer whitespace-nowrap"
            >
              {editingDates
                ? "Cancelar"
                : summary.comparison.has_custom_dates
                ? "Editar fechas"
                : "Definir fechas"}
            </button>
          </div>

          {editingDates && (
            <form
              onSubmit={handleSaveDates}
              className="p-3.5 rounded-lg bg-[#F6F7F8] border border-[#E5E7EB] flex flex-wrap items-end gap-3"
            >
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#525866] mb-1">
                  Inicio
                </label>
                <input
                  type="date"
                  value={editStartDate}
                  onChange={(e) => setEditStartDate(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-[#D1D5DB] bg-white text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#525866] mb-1">
                  Fin
                </label>
                <input
                  type="date"
                  value={editEndDate}
                  min={editStartDate || undefined}
                  onChange={(e) => setEditEndDate(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-[#D1D5DB] bg-white text-xs"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={savingDates}
                className="px-4 py-1.5 rounded-lg bg-[#111315] hover:bg-[#262A30] text-white text-xs font-semibold cursor-pointer"
              >
                {savingDates ? "Guardando..." : "Guardar"}
              </button>
            </form>
          )}

          {/* Period progress bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#525866] tabular-nums">
              <span>
                Día <strong className="text-[#111315]">{summary.comparison.elapsed_days}</strong> de{" "}
                <strong className="text-[#111315]">{summary.comparison.total_days}</strong> ({summary.comparison.progress_pct}%)
              </span>
              <span>
                {summary.comparison.days_remaining > 0
                  ? `Quedan ${summary.comparison.days_remaining} ${
                      summary.comparison.days_remaining === 1 ? "día" : "días"
                    }`
                  : "Periodo finalizado"}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-md bg-[#E5E7EB] overflow-hidden">
              <div
                className="h-full bg-[#111315] transition-all"
                style={{ width: `${summary.comparison.progress_pct}%` }}
              />
            </div>
          </div>

          {/* Side-by-side comparison */}
          {summary.comparison.members.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 border-t border-[#E5E7EB]">
              {(() => {
                const maxScore = Math.max(
                  1,
                  ...summary.comparison.members.map((m) => m.score)
                );
                return summary.comparison.members.map((mc) => {
                  const isLeader =
                    summary.comparison.leader_member_id === mc.member.id;
                  const barPct = Math.round((mc.score / maxScore) * 100);
                  return (
                    <div key={mc.member.id} className="pt-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-xs"
                            style={{ backgroundColor: mc.member.avatar_color }}
                          />
                          <span className="font-semibold text-sm text-[#111315]">
                            {mc.member.name}
                          </span>
                          {isLeader && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Adelante
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-sm font-bold text-[#111315] tabular-nums">
                          {mc.score} pts
                        </span>
                      </div>

                      <div className="w-full h-2.5 rounded-md bg-[#F3F4F6] overflow-hidden">
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${mc.score > 0 ? Math.max(8, barPct) : 0}%`,
                            backgroundColor: mc.member.avatar_color,
                          }}
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#525866] tabular-nums">
                        <span>
                          <strong className="text-[#111315]">
                            {mc.active_days}
                          </strong>{" "}
                          {mc.active_days === 1 ? "día activo" : "días activos"}
                        </span>
                        <span>
                          <strong className="text-[#111315]">
                            {mc.total_logs}
                          </strong>{" "}
                          {mc.total_logs === 1 ? "registro" : "registros"}
                        </span>
                        <span>
                          <strong className="text-[#111315]">
                            {mc.exercise_logs}
                          </strong>{" "}
                          {mc.exercise_logs === 1 ? "ejercicio" : "ejercicios"}
                        </span>
                        {mc.weight_change !== null &&
                          mc.weight_change !== 0 && (
                            <span
                              className={`font-semibold ${
                                mc.weight_change < 0
                                  ? "text-[#00A884]"
                                  : "text-[#F05438]"
                              }`}
                            >
                              {mc.weight_change > 0 ? "+" : ""}
                              {mc.weight_change} kg
                            </span>
                          )}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </section>

        {/* 2-Person Overview Strip */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {summary.members_summary.map((ms) => (
            <div
              key={ms.member.id}
              className="bg-white border border-[#E5E7EB] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-lg text-white font-bold text-base flex items-center justify-center shrink-0"
                    style={{ backgroundColor: ms.member.avatar_color }}
                  >
                    {ms.member.name.slice(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-semibold text-base text-[#111315]">
                        {ms.member.name}
                      </h2>
                      {activeMemberId === ms.member.id && (
                        <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-md bg-[#F3F4F6] text-[#525866]">
                          Tú
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#525866]">
                      {ms.today_logs === 0
                        ? "Sin registros hoy"
                        : `${ms.today_logs} ${
                            ms.today_logs === 1 ? "registro" : "registros"
                          } hoy`}
                    </p>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F6F7F8] border border-[#E5E7EB] text-[#111315] text-xs font-semibold tabular-nums">
                  <Flame className="w-3.5 h-3.5 text-[#F05438]" />
                  {ms.streak_days} {ms.streak_days === 1 ? "día" : "días"}
                </div>
              </div>

              <div className="flex flex-wrap items-end justify-between gap-4 pt-3 border-t border-[#E5E7EB]">
                <div>
                  <div className="text-[11px] font-medium text-[#525866] mb-1.5">
                    Actividad (7 días)
                  </div>
                  <div className="flex items-center gap-1.5">
                    {ms.last_7_days.map((day) => (
                      <div
                        key={day.date}
                        title={`${day.date}: ${day.count} registros`}
                        className="flex flex-col items-center gap-1"
                      >
                        <div
                          className="w-6 h-2.5 rounded-sm transition"
                          style={{
                            backgroundColor:
                              day.count > 0 ? ms.member.avatar_color : "#E5E7EB",
                          }}
                        />
                        <span className="font-mono text-[10px] text-[#525866]">
                          {shortDayLetter(day.date)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="text-right tabular-nums">
                  <div className="text-[11px] font-medium text-[#525866]">
                    Último peso
                  </div>
                  {ms.latest_weight !== null ? (
                    <div className="flex items-baseline justify-end gap-1.5 mt-0.5">
                      <span className="text-lg font-bold text-[#111315]">
                        {ms.latest_weight} kg
                      </span>
                      {ms.weight_change_total !== null &&
                        ms.weight_change_total !== 0 && (
                          <span
                            className={`text-xs font-semibold ${
                              ms.weight_change_total < 0
                                ? "text-[#00A884]"
                                : "text-[#F05438]"
                            }`}
                          >
                            {ms.weight_change_total > 0 ? "+" : ""}
                            {ms.weight_change_total} kg
                          </span>
                        )}
                    </div>
                  ) : (
                    <div className="text-xs text-[#9CA3AF] mt-1">Sin pesajes</div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {members.length < 2 && (
            <div className="bg-white border border-dashed border-[#D1D5DB] rounded-xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F05438] mb-1.5">
                  <UserPlus className="w-4 h-4" />
                  Falta el segundo integrante
                </div>
                <h2 className="font-semibold text-base text-[#111315]">
                  Comparte el código <span className="font-mono">{code}</span>
                </h2>
                <p className="text-xs text-[#525866] mt-1">
                  Puede entrar desde su navegador con el código, o agrégalo aquí
                  directamente:
                </p>
              </div>
              <form onSubmit={handleJoinPartner} className="flex gap-2">
                <input
                  type="text"
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  placeholder="Nombre del 2do integrante"
                  className="flex-1 px-3 py-2 rounded-lg border border-[#D1D5DB] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00A884]/25 focus:border-[#00A884]"
                  required
                />
                <button
                  type="submit"
                  disabled={joiningPartner}
                  className="px-4 py-2 rounded-lg bg-[#F05438] hover:bg-[#D94429] text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
                >
                  Agregar
                </button>
              </form>
            </div>
          )}
        </section>

        {/* Weekly Routines Section */}
        <section className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CalendarDays className="w-5 h-5 text-[#00A884]" />
              <div>
                <h2 className="font-semibold text-base text-[#111315]">
                  Rutinas semanales
                </h2>
                <p className="text-xs text-[#525866]">
                  Si falta un registro en un día programado, el otro integrante
                  recibe una alerta.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowRoutineForm((s) => !s)}
              className="px-3 py-1.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-semibold text-[#111315] flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              {showRoutineForm ? "Cerrar" : "Nueva rutina"}
            </button>
          </div>

          {showRoutineForm && (
            <form
              onSubmit={handleCreateRoutine}
              className="p-4 rounded-lg bg-[#F6F7F8] border border-[#E5E7EB] space-y-3.5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={routineTitle}
                  onChange={(e) => setRoutineTitle(e.target.value)}
                  placeholder="Ej. Entrenamiento de fuerza / Correr 5 km"
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#D1D5DB] bg-white text-sm"
                  required
                />
                <select
                  value={routineScope}
                  onChange={(e) =>
                    setRoutineScope(e.target.value as "shared" | "personal")
                  }
                  className="px-3 py-2 rounded-lg border border-[#D1D5DB] bg-white text-xs font-medium"
                >
                  <option value="shared">Para los dos</option>
                  <option value="personal">
                    Solo para {activeMember?.name || "mí"}
                  </option>
                </select>
              </div>

              <div className="flex flex-wrap items-end gap-4">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#525866] mb-1.5">
                    Días de la semana
                  </div>
                  <div className="flex items-center gap-1.5">
                    {WEEKDAY_CHIPS.map((d) => {
                      const active = routineDays.includes(d.id);
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => toggleRoutineDay(d.id)}
                          title={d.label}
                          className={`w-8 h-8 rounded-md text-xs font-bold transition cursor-pointer ${
                            active
                              ? "bg-[#111315] text-white"
                              : "bg-white border border-[#D1D5DB] text-[#525866] hover:border-[#111315]"
                          }`}
                        >
                          {d.short}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-end gap-2 ml-auto">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#525866] mb-1">
                      Categoría
                    </div>
                    <select
                      value={routineCategory}
                      onChange={(e) => {
                        const cat = e.target.value as CategoryType;
                        setRoutineCategory(cat);
                        setRoutineUnit(CATEGORY_META[cat].defaultUnit);
                      }}
                      className="px-2.5 py-2 rounded-lg border border-[#D1D5DB] bg-white text-xs font-medium"
                    >
                      <option value="exercise">Ejercicio</option>
                      <option value="nutrition">Comida</option>
                      <option value="weight">Peso</option>
                      <option value="habit">Hábito</option>
                    </select>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#525866] mb-1">
                      Meta
                    </div>
                    <input
                      type="number"
                      step="any"
                      value={routineTarget}
                      onChange={(e) => setRoutineTarget(e.target.value)}
                      placeholder="45"
                      className="w-20 px-2.5 py-2 rounded-lg border border-[#D1D5DB] bg-white text-xs"
                    />
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#525866] mb-1">
                      Unidad
                    </div>
                    <input
                      type="text"
                      value={routineUnit}
                      onChange={(e) => setRoutineUnit(e.target.value)}
                      placeholder="min"
                      className="w-20 px-2.5 py-2 rounded-lg border border-[#D1D5DB] bg-white text-xs"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingRoutine}
                className="px-4 py-2 rounded-lg bg-[#111315] hover:bg-[#262A30] text-white text-xs font-semibold cursor-pointer"
              >
                {submittingRoutine ? "Guardando..." : "Guardar rutina"}
              </button>
            </form>
          )}

          {routines.length === 0 ? (
            <div className="py-6 text-center text-sm text-[#525866] border-t border-[#E5E7EB]">
              Sin rutinas programadas todavía. Crea una rutina semanal para
              activar las alertas automáticas.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {routines.map((routine) => {
                const meta = CATEGORY_META[routine.category];
                const owner = members.find((m) => m.id === routine.member_id);
                const myProgress = routine.week_progress.find(
                  (p) => p.member_id === activeMemberId
                );
                const myTodayCell = myProgress?.days.find(
                  (d) => d.date === summary.today
                );
                const canCompleteToday =
                  myTodayCell && myTodayCell.status === "pending_today";

                return (
                  <div
                    key={routine.id}
                    className="p-4 rounded-lg border border-[#E5E7EB] bg-[#FAFAFB] flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${meta.badge}`}
                          >
                            {meta.label}
                          </span>
                          <span className="text-[11px] text-[#525866]">
                            {owner ? owner.name : "Ambos"}
                          </span>
                          {routine.target_value !== null && (
                            <span className="text-[11px] font-mono text-[#525866]">
                              · {routine.target_value} {routine.unit || ""}
                            </span>
                          )}
                        </div>
                        <h3 className="font-semibold text-sm text-[#111315]">
                          {routine.title}
                        </h3>
                      </div>

                      <button
                        onClick={() => handleDeleteRoutine(routine.id)}
                        className="p-1 text-[#9CA3AF] hover:text-red-600 transition cursor-pointer"
                        title="Eliminar rutina"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-2 pt-2.5 border-t border-[#E5E7EB]">
                      {routine.week_progress.map((mp) => (
                        <div
                          key={mp.member_id}
                          className="flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-1.5 min-w-[78px]">
                            <span
                              className="w-2.5 h-2.5 rounded-xs shrink-0"
                              style={{ backgroundColor: mp.member_color }}
                            />
                            <span className="text-xs font-medium text-[#111315] truncate">
                              {mp.member_name}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            {mp.days.map((d) => {
                              const chip = WEEKDAY_CHIPS[d.weekday];
                              let cellStyle =
                                "bg-transparent text-[#CBD5E1] border border-transparent";
                              let symbol = chip.short;
                              let title = `${chip.label} (${d.date}): Descanso`;

                              if (d.status === "completed") {
                                cellStyle =
                                  "bg-[#00A884] text-white border border-[#00A884]";
                                symbol = "✓";
                                title = `${chip.label} (${d.date}): Completado`;
                              } else if (d.status === "overdue") {
                                cellStyle =
                                  "bg-red-100 text-red-700 border border-red-300";
                                symbol = "!";
                                title = `${chip.label} (${d.date}): Sin registro (Alerta)`;
                              } else if (d.status === "pending_today") {
                                cellStyle =
                                  "bg-amber-100 text-amber-800 border border-amber-300";
                                title = `${chip.label} (${d.date}): Pendiente hoy`;
                              } else if (d.status === "upcoming") {
                                cellStyle =
                                  "bg-white text-[#111315] border border-[#D1D5DB]";
                                title = `${chip.label} (${d.date}): Programado`;
                              }

                              return (
                                <div
                                  key={d.date}
                                  title={title}
                                  className={`w-7 h-7 rounded-md font-mono text-[11px] font-bold flex items-center justify-center ${cellStyle}`}
                                >
                                  {symbol}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    {canCompleteToday && (
                      <div className="pt-2 border-t border-[#E5E7EB] flex justify-end">
                        <button
                          onClick={() => handleQuickCompleteRoutine(routine)}
                          disabled={completingRoutineId === routine.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00A884] hover:bg-[#008F70] text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap active:scale-[0.99]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {completingRoutineId === routine.id
                            ? "Registrando..."
                            : "Completar hoy"}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Main Workspace: Log Composer + Goals */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Daily Log Composer */}
          <div className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-xl p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-semibold text-base text-[#111315]">
                  Registrar actividad
                </h2>
                <p className="text-xs text-[#525866]">
                  Publicando como{" "}
                  <strong className="text-[#111315]">
                    {activeMember?.name || "—"}
                  </strong>
                </p>
              </div>
              <input
                type="date"
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                className="text-xs font-medium px-2.5 py-1.5 rounded-lg border border-[#D1D5DB] bg-white text-[#111315]"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
              {(Object.keys(CATEGORY_META) as CategoryType[]).map((cat) => {
                const meta = CATEGORY_META[cat];
                const Icon = meta.icon;
                const selected = logCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setLogCategory(cat);
                      setLogUnit(meta.defaultUnit);
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                      selected
                        ? "border-[#111315] bg-[#111315] text-white"
                        : "border-[#D1D5DB] bg-white text-[#111315] hover:bg-[#F3F4F6]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {meta.label}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleCreateLog} className="space-y-3.5">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#525866]">
                  Actividad
                </label>
                <input
                  type="text"
                  value={logTitle}
                  onChange={(e) => setLogTitle(e.target.value)}
                  placeholder={CATEGORY_META[logCategory].placeholder}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D1D5DB] bg-white focus:outline-none focus:ring-2 focus:ring-[#00A884]/25 focus:border-[#00A884] text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#525866]">
                    {CATEGORY_META[logCategory].valueLabel}
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={logValue}
                    onChange={(e) => setLogValue(e.target.value)}
                    placeholder={logCategory === "weight" ? "72.4" : "45"}
                    className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] bg-white text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#525866]">
                    Unidad
                  </label>
                  <input
                    type="text"
                    value={logUnit}
                    onChange={(e) => setLogUnit(e.target.value)}
                    placeholder={CATEGORY_META[logCategory].defaultUnit}
                    className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] bg-white text-sm"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1 space-y-1">
                  <label className="block text-xs font-semibold text-[#525866]">
                    Objetivo
                  </label>
                  <select
                    value={logGoalId}
                    onChange={(e) => setLogGoalId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] bg-white text-sm"
                  >
                    <option value="">Sin vincular</option>
                    {goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {logCategory === "weight" && (
                <p className="text-xs text-sky-800 bg-sky-50 border border-sky-200 px-3 py-2 rounded-lg">
                  Se calcula automáticamente cuánto subiste o bajaste respecto a
                  tu último pesaje.
                </p>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#525866]">
                  Nota (opcional)
                </label>
                <input
                  type="text"
                  value={logNotes}
                  onChange={(e) => setLogNotes(e.target.value)}
                  placeholder="Ej. Buena energía hoy"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D1D5DB] bg-white text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submittingLog || !activeMemberId}
                className="w-full py-2.5 rounded-lg bg-[#111315] hover:bg-[#262A30] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer active:scale-[0.99]"
              >
                <Plus className="w-4 h-4" />
                {submittingLog ? "Guardando..." : "Guardar registro"}
              </button>
            </form>
          </div>

          {/* Goals Panel */}
          <div className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-[#00A884]" />
                <h2 className="font-semibold text-base text-[#111315]">
                  Objetivos
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowGoalForm((s) => !s)}
                className="px-3 py-1.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-semibold text-[#111315] flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                {showGoalForm ? "Cerrar" : "Nuevo objetivo"}
              </button>
            </div>

            {showGoalForm && (
              <form
                onSubmit={handleCreateGoal}
                className="p-3.5 rounded-lg bg-[#F6F7F8] border border-[#E5E7EB] space-y-3"
              >
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={goalCategory}
                    onChange={(e) => {
                      const cat = e.target.value as CategoryType;
                      setGoalCategory(cat);
                      setGoalUnit(CATEGORY_META[cat].defaultUnit);
                    }}
                    className="px-2.5 py-2 rounded-lg border border-[#D1D5DB] bg-white text-xs font-medium"
                  >
                    <option value="exercise">Ejercicio</option>
                    <option value="nutrition">Comida</option>
                    <option value="weight">Peso</option>
                    <option value="habit">Hábito</option>
                  </select>
                  <select
                    value={goalScope}
                    onChange={(e) =>
                      setGoalScope(e.target.value as "shared" | "personal")
                    }
                    className="px-2.5 py-2 rounded-lg border border-[#D1D5DB] bg-white text-xs font-medium"
                  >
                    <option value="shared">Para los dos</option>
                    <option value="personal">
                      Solo para {activeMember?.name || "mí"}
                    </option>
                  </select>
                </div>

                <input
                  type="text"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  placeholder="Ej. Entrenar 45 min / Bajar a 68 kg"
                  className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] bg-white text-sm"
                  required
                />

                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    step="any"
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                    placeholder="Meta"
                    className="px-2.5 py-2 rounded-lg border border-[#D1D5DB] bg-white text-xs"
                  />
                  <input
                    type="text"
                    value={goalUnit}
                    onChange={(e) => setGoalUnit(e.target.value)}
                    placeholder="Unidad"
                    className="px-2.5 py-2 rounded-lg border border-[#D1D5DB] bg-white text-xs"
                  />
                  <select
                    value={goalFrequency}
                    onChange={(e) =>
                      setGoalFrequency(e.target.value as FrequencyType)
                    }
                    className="px-2 py-2 rounded-lg border border-[#D1D5DB] bg-white text-xs"
                  >
                    <option value="daily">Diario</option>
                    <option value="weekly">Semanal</option>
                    <option value="milestone">Meta</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={submittingGoal}
                  className="w-full py-2 rounded-lg bg-[#111315] hover:bg-[#262A30] text-white text-xs font-semibold cursor-pointer"
                >
                  {submittingGoal ? "Guardando..." : "Guardar objetivo"}
                </button>
              </form>
            )}

            {goals.length === 0 ? (
              <div className="py-6 text-center text-sm text-[#525866] border-t border-[#E5E7EB]">
                Agrega una meta de ejercicio, alimentación o peso para guiar la
                rutina.
              </div>
            ) : (
              <ul className="divide-y divide-[#E5E7EB] border-t border-[#E5E7EB]">
                {goals.map((g) => {
                  const meta = CATEGORY_META[g.category];
                  const owner = members.find((m) => m.id === g.member_id);
                  return (
                    <li
                      key={g.id}
                      className="py-3 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${meta.badge}`}
                          >
                            {meta.label}
                          </span>
                          <span className="text-[11px] text-[#525866]">
                            {owner ? owner.name : "Compartido"} ·{" "}
                            {FREQUENCY_LABEL[g.frequency]}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-[#111315]">
                          {g.title}
                        </p>
                        {g.target_value !== null && (
                          <p className="text-xs font-mono text-[#525866]">
                            Meta: {g.target_value} {g.unit || ""}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => handleDeleteGoal(g.id)}
                        className="p-1 text-[#9CA3AF] hover:text-red-600 transition cursor-pointer"
                        title="Eliminar objetivo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Daily Activity Feed */}
        <section className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-base text-[#111315]">
                Bitácora del dúo
              </h2>
              <p className="text-xs text-[#525866]">
                Últimos 21 días de actividad
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-[#F3F4F6] p-1 rounded-lg">
                <button
                  onClick={() => setFilterMember("all")}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    filterMember === "all"
                      ? "bg-white text-[#111315] shadow-xs"
                      : "text-[#525866]"
                  }`}
                >
                  Ambos
                </button>
                {members.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setFilterMember(m.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                      filterMember === m.id
                        ? "bg-white text-[#111315] shadow-xs"
                        : "text-[#525866]"
                    }`}
                  >
                    {m.name}
                  </button>
                ))}
              </div>

              <select
                value={filterCategory}
                onChange={(e) =>
                  setFilterCategory(e.target.value as CategoryType | "all")
                }
                className="px-3 py-1.5 rounded-lg border border-[#D1D5DB] bg-white text-xs font-semibold text-[#111315]"
              >
                <option value="all">Todas las categorías</option>
                <option value="exercise">Ejercicio</option>
                <option value="nutrition">Comida</option>
                <option value="weight">Peso</option>
                <option value="habit">Hábito</option>
              </select>
            </div>
          </div>

          {groupedLogs.length === 0 ? (
            <div className="text-center py-10 text-sm text-[#525866] border-t border-[#E5E7EB]">
              Aún no hay registros en la bitácora.
            </div>
          ) : (
            <div className="space-y-5 border-t border-[#E5E7EB] pt-4">
              {groupedLogs.map(([dateKey, dayLogs]) => (
                <div key={dateKey} className="space-y-2">
                  <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#525866]">
                    {formatDateHeading(dateKey, summary.today)}
                  </h3>
                  <div className="divide-y divide-[#E5E7EB] border border-[#E5E7EB] rounded-lg">
                    {dayLogs.map((log) => {
                      const meta = CATEGORY_META[log.category];
                      const Icon = meta.icon;
                      return (
                        <article
                          key={log.id}
                          className="p-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-3">
                            <div
                              className="w-8 h-8 rounded-md text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5"
                              style={{ backgroundColor: log.member_color }}
                            >
                              {log.member_name.slice(0, 1).toUpperCase()}
                            </div>

                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-sm text-[#111315]">
                                  {log.member_name}
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md border ${meta.badge}`}
                                >
                                  <Icon className="w-3 h-3" />
                                  {meta.label}
                                </span>
                                {log.goal_title && (
                                  <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#F6F7F8] border border-[#E5E7EB] text-[#525866]">
                                    Meta: {log.goal_title}
                                  </span>
                                )}
                              </div>

                              <p className="text-sm text-[#111315]">
                                <span className="font-medium">{log.title}</span>
                                {log.value !== null && (
                                  <span className="ml-2 font-mono font-bold text-[#00A884]">
                                    {log.value} {log.unit || ""}
                                  </span>
                                )}
                              </p>

                              {log.weight_delta !== null &&
                                log.weight_delta !== 0 && (
                                  <div
                                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                                      log.weight_delta < 0
                                        ? "text-[#00A884]"
                                        : "text-[#F05438]"
                                    }`}
                                  >
                                    {log.weight_delta < 0 ? (
                                      <TrendingDown className="w-3.5 h-3.5" />
                                    ) : (
                                      <TrendingUp className="w-3.5 h-3.5" />
                                    )}
                                    {log.weight_delta > 0 ? "+" : ""}
                                    {log.weight_delta} kg vs registro anterior
                                  </div>
                                )}

                              {log.notes && (
                                <p className="text-xs text-[#525866]">
                                  {log.notes}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                            <button
                              onClick={() => handleCheer(log.id)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#D1D5DB] hover:border-[#F05438] hover:text-[#F05438] text-xs font-semibold text-[#111315] transition cursor-pointer"
                              title="Dar ánimo"
                            >
                              <HeartHandshake className="w-3.5 h-3.5" />
                              Ánimo
                              {log.cheers_count > 0 && (
                                <span className="font-mono text-[#F05438]">
                                  {log.cheers_count}
                                </span>
                              )}
                            </button>

                            <button
                              onClick={() => handleDeleteLog(log.id)}
                              className="p-1.5 text-[#9CA3AF] hover:text-red-600 transition cursor-pointer"
                              title="Eliminar registro"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
