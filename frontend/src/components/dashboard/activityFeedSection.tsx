"use client";

import { useMemo, useState } from "react";
import {
  HeartHandshake,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { CATEGORY_META } from "@/constants/wellnessConstants";
import { wellnessApi } from "@/services/wellnessApi";
import { CategoryType, DailyLog, Member } from "@/types/wellnessTypes";
import { formatDateHeading } from "@/utils/dateUtils";

interface ActivityFeedSectionProps {
  code: string;
  today: string;
  logs: DailyLog[];
  members: Member[];
  onLogCheered: (updated: DailyLog) => void;
  onLogDeleted: () => Promise<void>;
  onError: (msg: string | null) => void;
}

export function ActivityFeedSection({
  code,
  today,
  logs,
  members,
  onLogCheered,
  onLogDeleted,
  onError,
}: ActivityFeedSectionProps) {
  const [filterMember, setFilterMember] = useState<number | "all">("all");
  const [filterCategory, setFilterCategory] = useState<CategoryType | "all">(
    "all"
  );

  const groupedLogs = useMemo(() => {
    const filtered = logs.filter((l) => {
      if (filterMember !== "all" && l.member_id !== filterMember) return false;
      if (filterCategory !== "all" && l.category !== filterCategory)
        return false;
      return true;
    });
    const groups: Record<string, DailyLog[]> = {};
    for (const log of filtered) {
      if (!groups[log.log_date]) groups[log.log_date] = [];
      groups[log.log_date].push(log);
    }
    return Object.entries(groups).sort(([a], [b]) => (a < b ? 1 : -1));
  }, [logs, filterMember, filterCategory]);

  async function handleCheer(logId: number) {
    try {
      const updated = await wellnessApi.cheerLog(code, logId);
      onLogCheered(updated);
    } catch {
      // ignore transient error
    }
  }

  async function handleDelete(logId: number) {
    try {
      await wellnessApi.deleteLog(code, logId);
      await onLogDeleted();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "No se pudo eliminar el registro."
      );
    }
  }

  return (
    <section className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-base text-[#111315]">
            Bitácora del dúo
          </h2>
          <p className="text-xs text-[#525866]">Últimos 21 días de actividad</p>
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
                {formatDateHeading(dateKey, today)}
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
                          onClick={() => handleDelete(log.id)}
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
  );
}
