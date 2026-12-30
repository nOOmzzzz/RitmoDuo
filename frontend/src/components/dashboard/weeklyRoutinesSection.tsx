"use client";

import { useState } from "react";
import { CalendarDays, CheckCircle2, Plus, Trash2 } from "lucide-react";
import { CATEGORY_META, WEEKDAY_CHIPS } from "@/constants/wellnessConstants";
import { wellnessApi } from "@/services/wellnessApi";
import { CategoryType, Member, Routine } from "@/types/wellnessTypes";

interface WeeklyRoutinesSectionProps {
  code: string;
  today: string;
  routines: Routine[];
  members: Member[];
  activeMember: Member | null;
  activeMemberId: number | null;
  onChanged: () => Promise<void>;
  onError: (msg: string | null) => void;
}

export function WeeklyRoutinesSection({
  code,
  today,
  routines,
  members,
  activeMember,
  activeMemberId,
  onChanged,
  onError,
}: WeeklyRoutinesSectionProps) {
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState<CategoryType>("exercise");
  const [scope, setScope] = useState<"shared" | "personal">("shared");
  const [title, setTitle] = useState("");
  const [days, setDays] = useState<number[]>([0, 2, 4]);
  const [target, setTarget] = useState("");
  const [unit, setUnit] = useState("min");
  const [submitting, setSubmitting] = useState(false);
  const [completingId, setCompletingId] = useState<number | null>(null);

  function toggleDay(dayId: number) {
    setDays((prev) =>
      prev.includes(dayId)
        ? prev.filter((d) => d !== dayId)
        : [...prev, dayId].sort((a, b) => a - b)
    );
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || days.length === 0) {
      onError("Escribe el nombre de la rutina y selecciona al menos un día.");
      return;
    }
    setSubmitting(true);
    onError(null);
    try {
      await wellnessApi.createRoutine(code, {
        member_id: scope === "personal" ? activeMemberId : null,
        category,
        title: title.trim(),
        days_of_week: days,
        target_value: target ? Number(target) : null,
        unit: unit.trim() || null,
      });
      setTitle("");
      setTarget("");
      setShowForm(false);
      await onChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : "No se pudo crear la rutina.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(routineId: number) {
    try {
      await wellnessApi.deleteRoutine(code, routineId);
      await onChanged();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "No se pudo eliminar la rutina."
      );
    }
  }

  async function handleQuickComplete(routine: Routine) {
    if (!activeMemberId) return;
    setCompletingId(routine.id);
    onError(null);
    try {
      await wellnessApi.createLog(code, {
        member_id: activeMemberId,
        goal_id: null,
        routine_id: routine.id,
        log_date: today,
        category: routine.category,
        title: routine.title,
        value: routine.target_value,
        unit: routine.unit,
        notes: "Completado desde la rutina semanal",
      });
      await onChanged();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "No se pudo marcar la rutina."
      );
    } finally {
      setCompletingId(null);
    }
  }

  return (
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
          onClick={() => setShowForm((s) => !s)}
          className="px-3 py-1.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-semibold text-[#111315] flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          {showForm ? "Cerrar" : "Nueva rutina"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="p-4 rounded-lg bg-[#F6F7F8] border border-[#E5E7EB] space-y-3.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Entrenamiento de fuerza / Correr 5 km"
              className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#D1D5DB] bg-white text-sm"
              required
            />
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as "shared" | "personal")}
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
                  const active = days.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => toggleDay(d.id)}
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
                  value={category}
                  onChange={(e) => {
                    const cat = e.target.value as CategoryType;
                    setCategory(cat);
                    setUnit(CATEGORY_META[cat].defaultUnit);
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
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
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
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="min"
                  className="w-20 px-2.5 py-2 rounded-lg border border-[#D1D5DB] bg-white text-xs"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-lg bg-[#111315] hover:bg-[#262A30] text-white text-xs font-semibold cursor-pointer"
          >
            {submitting ? "Guardando..." : "Guardar rutina"}
          </button>
        </form>
      )}

      {routines.length === 0 ? (
        <div className="py-6 text-center text-sm text-[#525866] border-t border-[#E5E7EB]">
          Sin rutinas programadas todavía. Crea una rutina semanal para activar
          las alertas automáticas.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {routines.map((routine) => {
            const meta = CATEGORY_META[routine.category];
            const owner = members.find((m) => m.id === routine.member_id);
            const myProgress = routine.week_progress.find(
              (p) => p.member_id === activeMemberId
            );
            const myTodayCell = myProgress?.days.find((d) => d.date === today);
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
                    onClick={() => handleDelete(routine.id)}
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
                          let cellTitle = `${chip.label} (${d.date}): Descanso`;

                          if (d.status === "completed") {
                            cellStyle =
                              "bg-[#00A884] text-white border border-[#00A884]";
                            symbol = "✓";
                            cellTitle = `${chip.label} (${d.date}): Completado`;
                          } else if (d.status === "overdue") {
                            cellStyle =
                              "bg-red-100 text-red-700 border border-red-300";
                            symbol = "!";
                            cellTitle = `${chip.label} (${d.date}): Sin registro (Alerta)`;
                          } else if (d.status === "pending_today") {
                            cellStyle =
                              "bg-amber-100 text-amber-800 border border-amber-300";
                            cellTitle = `${chip.label} (${d.date}): Pendiente hoy`;
                          } else if (d.status === "upcoming") {
                            cellStyle =
                              "bg-white text-[#111315] border border-[#D1D5DB]";
                            cellTitle = `${chip.label} (${d.date}): Programado`;
                          }

                          return (
                            <div
                              key={d.date}
                              title={cellTitle}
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
                      onClick={() => handleQuickComplete(routine)}
                      disabled={completingId === routine.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00A884] hover:bg-[#008F70] text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap active:scale-[0.99]"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {completingId === routine.id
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
  );
}
