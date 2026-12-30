"use client";

import { useState } from "react";
import { ArrowRight, KeyRound, Users } from "lucide-react";
import { AVATAR_COLORS } from "@/constants/wellnessConstants";
import { wellnessApi } from "@/services/wellnessApi";
import { DuoSession } from "@/types/wellnessTypes";
import { offsetDateISO } from "@/utils/dateUtils";

interface SessionAuthCardProps {
  onSuccess: (session: DuoSession, memberId: number, memberName: string) => void;
}

export function SessionAuthCard({ onSuccess }: SessionAuthCardProps) {
  const [mode, setMode] = useState<"create" | "join">("create");

  const [sessionName, setSessionName] = useState("");
  const [creatorName, setCreatorName] = useState("");
  const [creatorColor, setCreatorColor] = useState(AVATAR_COLORS[0].value);
  const [startDate, setStartDate] = useState(() => offsetDateISO(0));
  const [endDate, setEndDate] = useState(() => offsetDateISO(30));

  const [joinCode, setJoinCode] = useState("");
  const [joinName, setJoinName] = useState("");
  const [joinColor, setJoinColor] = useState(AVATAR_COLORS[1].value);
  const [previewSession, setPreviewSession] = useState<DuoSession | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!sessionName.trim() || !creatorName.trim()) {
      setError("Completa el nombre del espacio y tu nombre.");
      return;
    }
    setLoading(true);
    try {
      const res = await wellnessApi.createSession({
        session_name: sessionName.trim(),
        member_name: creatorName.trim(),
        avatar_color: creatorColor,
        start_date: startDate || null,
        end_date: endDate || null,
      });
      onSuccess(res.session, res.member.id, res.member.name);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo crear la sesión."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleLookupCode() {
    setError(null);
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    try {
      const found = await wellnessApi.getSession(cleaned);
      setPreviewSession(found);
    } catch (err) {
      setPreviewSession(null);
      setError(err instanceof Error ? err.message : "Código no encontrado.");
    } finally {
      setLoading(false);
    }
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned || !joinName.trim()) {
      setError("Ingresa el código de sesión y tu nombre.");
      return;
    }
    setLoading(true);
    try {
      const res = await wellnessApi.joinSession(cleaned, {
        member_name: joinName.trim(),
        avatar_color: joinColor,
      });
      onSuccess(res.session, res.member.id, res.member.name);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo unir a la sesión."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="lg:col-span-6">
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-7 shadow-[0_1px_2px_rgba(17,19,21,0.04)]">
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#F3F4F6] rounded-lg mb-6">
          <button
            type="button"
            onClick={() => {
              setMode("create");
              setError(null);
            }}
            className={`py-2 px-3 rounded-md text-sm font-medium flex items-center justify-center gap-2 transition cursor-pointer ${
              mode === "create"
                ? "bg-white text-[#111315] shadow-xs"
                : "text-[#525866] hover:text-[#111315]"
            }`}
          >
            <Users className="w-4 h-4" />
            Crear espacio
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("join");
              setError(null);
            }}
            className={`py-2 px-3 rounded-md text-sm font-medium flex items-center justify-center gap-2 transition cursor-pointer ${
              mode === "join"
                ? "bg-white text-[#111315] shadow-xs"
                : "text-[#525866] hover:text-[#111315]"
            }`}
          >
            <KeyRound className="w-4 h-4" />
            Unirme con código
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        {mode === "create" ? (
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
                Nombre del espacio
              </label>
              <input
                type="text"
                value={sessionName}
                onChange={(e) => setSessionName(e.target.value)}
                placeholder="Ej. Reto 30 Días"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D1D5DB] bg-white focus:outline-none focus:ring-2 focus:ring-[#00A884]/25 focus:border-[#00A884] text-sm text-[#111315] placeholder:text-[#9CA3AF]"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
                Tu nombre
              </label>
              <input
                type="text"
                value={creatorName}
                onChange={(e) => setCreatorName(e.target.value)}
                placeholder="Ej. Ana"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D1D5DB] bg-white focus:outline-none focus:ring-2 focus:ring-[#00A884]/25 focus:border-[#00A884] text-sm text-[#111315] placeholder:text-[#9CA3AF]"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
                  Fecha de inicio
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111315]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
                  Fecha de fin
                </label>
                <input
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111315]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
                Color de perfil
              </label>
              <div className="flex items-center gap-2.5 pt-0.5">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setCreatorColor(c.value)}
                    title={c.name}
                    className={`w-7 h-7 rounded-md transition cursor-pointer ${
                      creatorColor === c.value
                        ? "ring-2 ring-offset-2 ring-[#111315]"
                        : "opacity-75 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: c.value }}
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 rounded-lg bg-[#111315] hover:bg-[#262A30] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap active:scale-[0.99]"
            >
              {loading ? "Creando espacio..." : "Crear espacio"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleJoin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
                Código compartido
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="DUO-7X4K"
                  className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#D1D5DB] bg-white focus:outline-none focus:ring-2 focus:ring-[#00A884]/25 focus:border-[#00A884] text-sm font-mono uppercase text-[#111315]"
                  required
                />
                <button
                  type="button"
                  onClick={handleLookupCode}
                  disabled={loading || !joinCode.trim()}
                  className="px-4 py-2.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-sm font-medium text-[#111315] transition cursor-pointer"
                >
                  Buscar
                </button>
              </div>
            </div>

            {previewSession && (
              <div className="p-3.5 rounded-lg bg-[#F6F7F8] border border-[#E5E7EB] text-sm space-y-2">
                <div className="font-semibold text-[#111315]">
                  {previewSession.name}
                </div>
                <div className="text-xs text-[#525866]">
                  Integrantes ({previewSession.members.length}/2):
                </div>
                <div className="flex flex-wrap gap-2">
                  {previewSession.members.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setJoinName(m.name)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-[#D1D5DB] text-xs font-medium hover:border-[#111315] cursor-pointer"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-sm"
                        style={{ backgroundColor: m.avatar_color }}
                      />
                      Entrar como {m.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
                Tu nombre
              </label>
              <input
                type="text"
                value={joinName}
                onChange={(e) => setJoinName(e.target.value)}
                placeholder="Ej. Carlos"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D1D5DB] bg-white focus:outline-none focus:ring-2 focus:ring-[#00A884]/25 focus:border-[#00A884] text-sm text-[#111315]"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
                Color de perfil
              </label>
              <div className="flex items-center gap-2.5 pt-0.5">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setJoinColor(c.value)}
                    title={c.name}
                    className={`w-7 h-7 rounded-md transition cursor-pointer ${
                      joinColor === c.value
                        ? "ring-2 ring-offset-2 ring-[#111315]"
                        : "opacity-75 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: c.value }}
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 rounded-lg bg-[#F05438] hover:bg-[#D94429] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap active:scale-[0.99]"
            >
              {loading ? "Entrando..." : "Unirme al espacio"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
