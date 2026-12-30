"use client";

import { useState } from "react";
import { Check, Copy, LogOut, RefreshCw } from "lucide-react";
import { Member } from "@/types/wellnessTypes";

interface DashboardHeaderProps {
  sessionName: string;
  code: string;
  members: Member[];
  activeMemberId: number | null;
  syncing: boolean;
  onSelectMember: (id: number) => void;
  onRefresh: () => void;
  onExit: () => void;
}

export function DashboardHeader({
  sessionName,
  code,
  members,
  activeMemberId,
  syncing,
  onSelectMember,
  onRefresh,
  onExit,
}: DashboardHeaderProps) {
  const [copied, setCopied] = useState(false);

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
            onClick={onRefresh}
            className="p-2 rounded-lg bg-white border border-[#D1D5DB] text-[#525866] hover:text-[#111315] hover:bg-[#F3F4F6] cursor-pointer transition"
            title="Actualizar ahora"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
          </button>

          <div className="flex items-center gap-1 bg-[#F3F4F6] rounded-lg p-1">
            {members.map((m) => (
              <button
                key={m.id}
                onClick={() => onSelectMember(m.id)}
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
            onClick={onExit}
            className="p-2 rounded-lg bg-white border border-[#D1D5DB] text-[#525866] hover:text-[#111315] hover:bg-[#F3F4F6] cursor-pointer transition"
            title="Cambiar de espacio"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
