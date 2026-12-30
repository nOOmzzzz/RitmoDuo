"use client";

import { useState } from "react";
import { Plus, Target, Trash2 } from "lucide-react";
import { CATEGORY_META, FREQUENCY_LABEL } from "@/constants/wellnessConstants";
import { wellnessApi } from "@/services/wellnessApi";
import {
  CategoryType,
  FrequencyType,
  Goal,
  Member,
} from "@/types/wellnessTypes";

interface GoalsSectionProps {
  code: string;
  goals: Goal[];
  members: Member[];
  activeMember: Member | null;
  activeMemberId: number | null;
  onChanged: () => Promise<void>;
  onError: (msg: string | null) => void;
}

export function GoalsSection({
  code,
  goals,
  members,
  activeMember,
  activeMemberId,
  onChanged,
  onError,
}: GoalsSectionProps) {
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState<CategoryType>("exercise");
  const [scope, setScope] = useState<"shared" | "personal">("shared");
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  const [unit, setUnit] = useState("min");
  const [frequency, setFrequency] = useState<FrequencyType>("daily");
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    onError(null);
    try {
      await wellnessApi.createGoal(code, {
        member_id: scope === "personal" ? activeMemberId : null,
        category,
        title: title.trim(),
        target_value: target ? Number(target) : null,
        unit: unit.trim() || null,
        frequency,
      });
      setTitle("");
      setTarget("");
      setShowForm(false);
      await onChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Error al crear objetivo.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(goalId: number) {
    try {
      await wellnessApi.deleteGoal(code, goalId);
      await onChanged();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "No se pudo eliminar el objetivo."
      );
    }
  }

  return (
    <div className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-[#00A884]" />
          <h2 className="font-semibold text-base text-[#111315]">Objetivos</h2>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="px-3 py-1.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-semibold text-[#111315] flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          {showForm ? "Cerrar" : "Nuevo objetivo"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="p-3.5 rounded-lg bg-[#F6F7F8] border border-[#E5E7EB] space-y-3"
        >
          <div className="grid grid-cols-2 gap-2">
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
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as "shared" | "personal")}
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
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej. Entrenar 45 min / Bajar a 68 kg"
            className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] bg-white text-sm"
            required
          />

          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              step="any"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="Meta"
              className="px-2.5 py-2 rounded-lg border border-[#D1D5DB] bg-white text-xs"
            />
            <input
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="Unidad"
              className="px-2.5 py-2 rounded-lg border border-[#D1D5DB] bg-white text-xs"
            />
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as FrequencyType)}
              className="px-2 py-2 rounded-lg border border-[#D1D5DB] bg-white text-xs"
            >
              <option value="daily">Diario</option>
              <option value="weekly">Semanal</option>
              <option value="milestone">Meta</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2 rounded-lg bg-[#111315] hover:bg-[#262A30] text-white text-xs font-semibold cursor-pointer"
          >
            {submitting ? "Guardando..." : "Guardar objetivo"}
          </button>
        </form>
      )}

      {goals.length === 0 ? (
        <div className="py-6 text-center text-sm text-[#525866] border-t border-[#E5E7EB]">
          Agrega una meta de ejercicio, alimentación o peso para guiar la rutina.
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
                  onClick={() => handleDelete(g.id)}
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
  );
}
