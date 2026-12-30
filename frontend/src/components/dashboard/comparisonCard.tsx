"use client";

import { useState } from "react";
import { CalendarRange, Trophy } from "lucide-react";
import { wellnessApi } from "@/services/wellnessApi";
import { DuoComparison, DuoSession } from "@/types/wellnessTypes";

interface ComparisonCardProps {
  code: string;
  session: DuoSession;
  comparison: DuoComparison;
  onUpdated: () => Promise<void>;
  onError: (msg: string | null) => void;
}

export function ComparisonCard({
  code,
  session,
  comparison,
  onUpdated,
  onError,
}: ComparisonCardProps) {
  const [editingDates, setEditingDates] = useState(false);
  const [editStartDate, setEditStartDate] = useState("");
  const [editEndDate, setEditEndDate] = useState("");
  const [savingDates, setSavingDates] = useState(false);

  function openDateEditor() {
    setEditStartDate(session.start_date || comparison.start_date);
    setEditEndDate(session.end_date || comparison.end_date);
    setEditingDates(true);
  }

  async function handleSaveDates(e: React.FormEvent) {
    e.preventDefault();
    if (!editStartDate || !editEndDate) {
      onError("Selecciona fecha de inicio y fecha de fin.");
      return;
    }
    setSavingDates(true);
    onError(null);
    try {
      await wellnessApi.updateSession(code, {
        start_date: editStartDate,
        end_date: editEndDate,
      });
      setEditingDates(false);
      await onUpdated();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "No se pudieron guardar las fechas."
      );
    } finally {
      setSavingDates(false);
    }
  }

  const maxScore = Math.max(1, ...comparison.members.map((m) => m.score));

  return (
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
              {comparison.start_date} a {comparison.end_date}
            </span>
          </div>
          <p className="text-sm font-medium text-[#111315]">
            {comparison.headline}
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
            : comparison.has_custom_dates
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

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-[#525866] tabular-nums">
          <span>
            Día <strong className="text-[#111315]">{comparison.elapsed_days}</strong>{" "}
            de <strong className="text-[#111315]">{comparison.total_days}</strong> (
            {comparison.progress_pct}%)
          </span>
          <span>
            {comparison.days_remaining > 0
              ? `Quedan ${comparison.days_remaining} ${
                  comparison.days_remaining === 1 ? "día" : "días"
                }`
              : "Periodo finalizado"}
          </span>
        </div>
        <div className="w-full h-2.5 rounded-md bg-[#E5E7EB] overflow-hidden">
          <div
            className="h-full bg-[#111315] transition-all"
            style={{ width: `${comparison.progress_pct}%` }}
          />
        </div>
      </div>

      {comparison.members.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 border-t border-[#E5E7EB]">
          {comparison.members.map((mc) => {
            const isLeader = comparison.leader_member_id === mc.member.id;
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
                    <strong className="text-[#111315]">{mc.active_days}</strong>{" "}
                    {mc.active_days === 1 ? "día activo" : "días activos"}
                  </span>
                  <span>
                    <strong className="text-[#111315]">{mc.total_logs}</strong>{" "}
                    {mc.total_logs === 1 ? "registro" : "registros"}
                  </span>
                  <span>
                    <strong className="text-[#111315]">{mc.exercise_logs}</strong>{" "}
                    {mc.exercise_logs === 1 ? "ejercicio" : "ejercicios"}
                  </span>
                  {mc.weight_change !== null && mc.weight_change !== 0 && (
                    <span
                      className={`font-semibold ${
                        mc.weight_change < 0 ? "text-[#00A884]" : "text-[#F05438]"
                      }`}
                    >
                      {mc.weight_change > 0 ? "+" : ""}
                      {mc.weight_change} kg
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
