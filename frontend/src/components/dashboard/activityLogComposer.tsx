"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { CATEGORY_META } from "@/constants/wellnessConstants";
import { wellnessApi } from "@/services/wellnessApi";
import { CategoryType, Goal, Member } from "@/types/wellnessTypes";
import { localTodayISO } from "@/utils/dateUtils";

interface ActivityLogComposerProps {
  code: string;
  goals: Goal[];
  activeMember: Member | null;
  activeMemberId: number | null;
  onCreated: () => Promise<void>;
  onError: (msg: string | null) => void;
}

export function ActivityLogComposer({
  code,
  goals,
  activeMember,
  activeMemberId,
  onCreated,
  onError,
}: ActivityLogComposerProps) {
  const [category, setCategory] = useState<CategoryType>("exercise");
  const [title, setTitle] = useState("");
  const [value, setValue] = useState("");
  const [unit, setUnit] = useState("min");
  const [logDate, setLogDate] = useState(() => localTodayISO());
  const [goalId, setGoalId] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeMemberId || !title.trim()) return;
    setSubmitting(true);
    onError(null);
    try {
      await wellnessApi.createLog(code, {
        member_id: activeMemberId,
        goal_id: goalId ? Number(goalId) : null,
        log_date: logDate,
        category,
        title: title.trim(),
        value: value ? Number(value) : null,
        unit: unit.trim() || null,
        notes: notes.trim() || null,
      });
      setTitle("");
      setValue("");
      setNotes("");
      setGoalId("");
      await onCreated();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "Error al guardar el registro."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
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
          const selected = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setUnit(meta.defaultUnit);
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

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[#525866]">
            Actividad
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={CATEGORY_META[category].placeholder}
            className="w-full px-3.5 py-2 rounded-lg border border-[#D1D5DB] bg-white focus:outline-none focus:ring-2 focus:ring-[#00A884]/25 focus:border-[#00A884] text-sm"
            required
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[#525866]">
              {CATEGORY_META[category].valueLabel}
            </label>
            <input
              type="number"
              step="any"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={category === "weight" ? "72.4" : "45"}
              className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] bg-white text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[#525866]">
              Unidad
            </label>
            <input
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder={CATEGORY_META[category].defaultUnit}
              className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] bg-white text-sm"
            />
          </div>
          <div className="col-span-2 sm:col-span-1 space-y-1">
            <label className="block text-xs font-semibold text-[#525866]">
              Objetivo
            </label>
            <select
              value={goalId}
              onChange={(e) => setGoalId(e.target.value)}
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

        {category === "weight" && (
          <p className="text-xs text-sky-800 bg-sky-50 border border-sky-200 px-3 py-2 rounded-lg">
            Se calcula automáticamente cuánto subiste o bajaste respecto a tu
            último pesaje.
          </p>
        )}

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[#525866]">
            Nota (opcional)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ej. Buena energía hoy"
            className="w-full px-3.5 py-2 rounded-lg border border-[#D1D5DB] bg-white text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !activeMemberId}
          className="w-full py-2.5 rounded-lg bg-[#111315] hover:bg-[#262A30] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer active:scale-[0.99]"
        >
          <Plus className="w-4 h-4" />
          {submitting ? "Guardando..." : "Guardar registro"}
        </button>
      </form>
    </div>
  );
}
