"use client";

import { useState } from "react";
import { Check, Copy, LogOut, RefreshCw, ShieldCheck } from "lucide-react";
import { Member } from "@/types/wellnessTypes";

interface DashboardHeaderProps {
  sessionName: string;
  code: string;
  members: Member[];
  activeMember: Member | null;
  syncing: boolean;
  onRefresh: () => void;
  onSignOut: () => void;
}

export function DashboardHeader({
  sessionName,
  code,
  members,
  activeMember,
  syncing,
  onRefresh,
  onSignOut,
}: DashboardHeaderProps) {
  const [copied, setCopied] = useState(false);

  const isFullySealed =
    members.length >= 2 && members.every((m) => m.is_claimed !== false);

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  }

  return (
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
                {sessionName}
              </h1>

              {isFullySealed ? (
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] font-medium text-emerald-700 shrink-0">
                  <ShieldCheck className="w-3 h-3" />
                  Dúo vinculado
                </span>
              ) : (
                <button
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#F6F7F8] border border-[#E5E7EB] hover:border-[#111315] font-mono text-xs font-semibold text-[#111315] transition cursor-pointer shrink-0"
                  title="Copiar código para invitar a tu compañero/a"
                >
                  {code}
                  {copied ? (
                    <Check className="w-3 h-3 text-[#00A884]" />
                  ) : (
                    <Copy className="w-3 h-3 text-[#525866]" />
                  )}
                </button>
              )}

              <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-medium text-[#00A884]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00A884]" />
                En vivo
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onRefresh}
            className="p-2 rounded-lg bg-white border border-[#D1D5DB] text-[#525866] hover:text-[#111315] hover:bg-[#F3F4F6] cursor-pointer transition"
            title="Actualizar ahora"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
          </button>

          {activeMember && (
            <div className="px-3 py-1.5 rounded-lg bg-[#F3F4F6] text-xs font-semibold text-[#111315] flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-xs"
                style={{ backgroundColor: activeMember.avatar_color }}
              />
              {activeMember.name}
            </div>
          )}

          <button
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#D1D5DB] text-xs font-semibold text-[#525866] hover:text-[#111315] hover:bg-[#F3F4F6] cursor-pointer transition"
            title="Cerrar sesión"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </div>
    </header>
  );
}
