"use client";

import { useState } from "react";
import { ArrowRight, Lock } from "lucide-react";

interface SessionUnlockCardProps {
  code: string;
  onUnlock: (memberName: string, pin: string) => Promise<void>;
  onBackHome: () => void;
}

export function SessionUnlockCard({
  code,
  onUnlock,
  onBackHome,
}: SessionUnlockCardProps) {
  const [memberName, setMemberName] = useState("");
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await onUnlock(memberName, pin);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo validar el acceso."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F7F8] flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-7 space-y-5">
        <div className="flex items-center gap-3">
          <img
            src="/logo.jpg"
            alt="RitmoDuo"
            className="w-10 h-10 rounded-lg object-cover border border-[#E5E7EB]"
          />
          <div>
            <h1 className="font-semibold text-base text-[#111315]">
              Espacio protegido
            </h1>
            <p className="text-xs text-[#525866] font-mono">{code}</p>
          </div>
        </div>

        <p className="text-sm text-[#525866]">
          Ingresa tu nombre y el PIN secreto del espacio para desbloquear el
          tablero.
        </p>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
              Tu nombre
            </label>
            <input
              type="text"
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              placeholder="Ej. Ana o Carlos"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D1D5DB] bg-white text-sm"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#525866]">
              <Lock className="w-3 h-3" />
              PIN secreto
            </label>
            <input
              type="password"
              inputMode="numeric"
              minLength={4}
              maxLength={16}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="PIN del espacio"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D1D5DB] bg-white text-sm font-mono"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-[#111315] hover:bg-[#262A30] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? "Verificando..." : "Entrar al espacio"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <button
          type="button"
          onClick={onBackHome}
          className="w-full text-xs font-medium text-[#525866] hover:text-[#111315] cursor-pointer"
        >
          Volver al inicio
        </button>
      </div>
    </div>
  );
}
