"use client";

import { useState } from "react";
import { Check, Copy, Flame, UserPlus } from "lucide-react";
import { MemberSummary } from "@/types/wellnessTypes";
import { shortDayLetter } from "@/utils/dateUtils";

interface MemberOverviewGridProps {
  code: string;
  membersSummary: MemberSummary[];
  activeMemberId: number | null;
}

export function MemberOverviewGrid({
  code,
  membersSummary,
  activeMemberId,
}: MemberOverviewGridProps) {
  const [copied, setCopied] = useState(false);

  async function copyInviteCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {membersSummary.map((ms) => (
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

      {membersSummary.length < 2 && (
        <div className="bg-white border border-dashed border-[#D1D5DB] rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F05438] mb-1.5">
              <UserPlus className="w-4 h-4" />
              Invita a tu compañero/a
            </div>
            <h2 className="font-semibold text-base text-[#111315]">
              Código de invitación:{" "}
              <span className="font-mono text-[#00A884]">{code}</span>
            </h2>
            <p className="text-xs text-[#525866] mt-1">
              Pídele que cree su cuenta personal y elija la pestaña{" "}
              <strong>Invitación</strong> con este código y el PIN que definiste.
              Al unirse, el espacio quedará cerrado para ustedes dos.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={copyInviteCode}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-semibold text-[#111315] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#00A884]" />
                  Código copiado
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copiar código {code}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
