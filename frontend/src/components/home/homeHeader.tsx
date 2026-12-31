"use client";

import { ArrowRight } from "lucide-react";

interface HomeHeaderProps {
  userName?: string | null;
  onGoDashboard: () => void;
}

export function HomeHeader({ userName, onGoDashboard }: HomeHeaderProps) {
  return (
    <header className="h-16 bg-white border-b border-[#E5E7EB]">
      <div className="max-w-6xl h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo.jpg"
            alt="RitmoDuo"
            className="w-9 h-9 rounded-lg object-cover border border-[#E5E7EB] bg-white"
          />
          <span className="font-semibold text-base tracking-tight text-[#111315]">
            RitmoDuo
          </span>
        </div>

        {userName && (
          <button
            onClick={onGoDashboard}
            className="text-xs sm:text-sm font-medium text-[#111315] hover:bg-[#F3F4F6] bg-white border border-[#D1D5DB] px-3 py-1.5 rounded-lg flex items-center gap-2 transition cursor-pointer whitespace-nowrap active:scale-[0.99]"
          >
            <span>Ir a mi tablero ({userName})</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#00A884]" />
          </button>
        )}
      </div>
    </header>
  );
}
