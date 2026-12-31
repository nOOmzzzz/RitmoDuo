"use client";

import { useEffect, useState } from "react";
import { ArrowRight, History, KeyRound, Lock, LogOut, Users } from "lucide-react";
import { AVATAR_COLORS } from "@/constants/wellnessConstants";
import { wellnessApi } from "@/services/wellnessApi";
import { LegacyPreview } from "@/types/wellnessTypes";
import { offsetDateISO } from "@/utils/dateUtils";

interface WorkspaceSetupCardProps {
  userName: string;
  initialMigrateCode?: string | null;
  onLinked: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function WorkspaceSetupCard({
  userName,
  initialMigrateCode,
  onLinked,
  onSignOut,
}: WorkspaceSetupCardProps) {
  const [tab, setTab] = useState<"create" | "join" | "legacy">(
    initialMigrateCode ? "legacy" : "create"
  );

  // Create new workspace
  const [sessionName, setSessionName] = useState("");
  const [memberName, setMemberName] = useState(userName);
  const [pin, setPin] = useState("");
  const [color, setColor] = useState(AVATAR_COLORS[0].value);
  const [startDate, setStartDate] = useState(() => offsetDateISO(0));
  const [endDate, setEndDate] = useState(() => offsetDateISO(30));

  // Join partner's workspace
  const [joinCode, setJoinCode] = useState("");
  const [joinPin, setJoinPin] = useState("");
  const [joinName, setJoinName] = useState(userName);
  const [joinColor, setJoinColor] = useState(AVATAR_COLORS[1].value);

  // Legacy migration fallback
  const [legacyCode, setLegacyCode] = useState(
    (initialMigrateCode || "").toUpperCase()
  );
  const [legacyPin, setLegacyPin] = useState("");
  const [legacyPreview, setLegacyPreview] = useState<LegacyPreview | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (userName) {
      setMemberName((prev) => prev || userName);
      setJoinName((prev) => prev || userName);
    }
  }, [userName]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await wellnessApi.createMyWorkspace({
        session_name: sessionName.trim(),
        member_name: memberName.trim() || userName,
        pin: pin.trim(),
        avatar_color: color,
        start_date: startDate || null,
        end_date: endDate || null,
      });
      await onLinked();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo crear el espacio."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await wellnessApi.joinMyWorkspace({
        code: joinCode.trim().toUpperCase(),
        pin: joinPin.trim(),
        member_name: joinName.trim() || userName,
        avatar_color: joinColor,
      });
      await onLinked();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo unir al espacio."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleLegacyPreview(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const preview = await wellnessApi.previewLegacyWorkspace({
        code: legacyCode.trim().toUpperCase(),
        pin: legacyPin.trim() || undefined,
      });
      setLegacyPreview(preview);
    } catch (err) {
      setLegacyPreview(null);
      setError(
        err instanceof Error ? err.message : "No se pudo verificar el código."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleLegacyClaim(memberId: number) {
    setError(null);
    setLoading(true);
    try {
      await wellnessApi.claimLegacyWorkspace({
        code: legacyCode.trim().toUpperCase(),
        pin: legacyPin.trim() || undefined,
        member_id: memberId,
      });
      await onLinked();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo reclamar el perfil."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F7F8] text-[#111315]">
      <header className="h-16 bg-white border-b border-[#E5E7EB]">
        <div className="max-w-5xl h-full mx-auto px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.jpg"
              alt="RitmoDuo"
              className="w-9 h-9 rounded-lg object-cover border border-[#E5E7EB]"
            />
            <span className="font-semibold text-base text-[#111315]">
              RitmoDuo
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-[#525866]">
              Sesión: <strong className="text-[#111315]">{userName}</strong>
            </span>
            <button
              onClick={onSignOut}
              className="p-2 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-[#525866] hover:text-[#111315] cursor-pointer"
              title="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 py-10">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-7 space-y-5">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-[#111315]">
              Vincula tu espacio de bienestar
            </h1>
            <p className="text-xs text-[#525866]">
              Solo haces este paso una vez. Después entrarás directo a tu
              tablero al iniciar sesión.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 bg-[#F3F4F6] rounded-lg">
            <button
              type="button"
              onClick={() => {
                setTab("create");
                setError(null);
              }}
              className={`py-2 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                tab === "create"
                  ? "bg-white text-[#111315] shadow-xs"
                  : "text-[#525866]"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Crear nuevo
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("join");
                setError(null);
              }}
              className={`py-2 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                tab === "join"
                  ? "bg-white text-[#111315] shadow-xs"
                  : "text-[#525866]"
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              Invitación
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("legacy");
                setError(null);
              }}
              className={`py-2 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                tab === "legacy"
                  ? "bg-white text-[#111315] shadow-xs"
                  : "text-[#525866]"
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Migrar DUO
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          {tab === "create" && (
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
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D1D5DB] text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
                    Nombre visible
                  </label>
                  <input
                    type="text"
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D1D5DB] text-sm"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#525866]">
                    <Lock className="w-3 h-3" />
                    PIN para invitar
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    minLength={4}
                    maxLength={16}
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="4 a 8 dígitos"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D1D5DB] text-sm font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
                    Inicio
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
                    Fin
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
                  Color de perfil
                </label>
                <div className="flex items-center gap-2.5">
                  {AVATAR_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setColor(c.value)}
                      className={`w-7 h-7 rounded-md cursor-pointer ${
                        color === c.value
                          ? "ring-2 ring-offset-2 ring-[#111315]"
                          : "opacity-75"
                      }`}
                      style={{ backgroundColor: c.value }}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-[#111315] hover:bg-[#262A30] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? "Creando..." : "Crear espacio y vincular cuenta"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {tab === "join" && (
            <form onSubmit={handleJoin} className="space-y-4">
              <p className="text-xs text-[#525866]">
                Ingresa el código y PIN de invitación que te compartió tu
                compañero/a. Al unirte, el espacio quedará cerrado solo para sus
                2 cuentas.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
                    Código
                  </label>
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="DUO-XXXXXX"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D1D5DB] text-sm font-mono uppercase"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
                    PIN
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    minLength={4}
                    maxLength={16}
                    value={joinPin}
                    onChange={(e) => setJoinPin(e.target.value)}
                    placeholder="PIN de invitación"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D1D5DB] text-sm font-mono"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
                  Nombre visible
                </label>
                <input
                  type="text"
                  value={joinName}
                  onChange={(e) => setJoinName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D1D5DB] text-sm"
                  required
                />
              </div>

              <div className="flex items-center gap-2.5">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setJoinColor(c.value)}
                    className={`w-7 h-7 rounded-md cursor-pointer ${
                      joinColor === c.value
                        ? "ring-2 ring-offset-2 ring-[#111315]"
                        : "opacity-75"
                    }`}
                    style={{ backgroundColor: c.value }}
                  />
                ))}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-[#F05438] hover:bg-[#D94429] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? "Vinculando..." : "Unirme y vincular cuenta"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {tab === "legacy" && (
            <div className="space-y-4">
              <p className="text-xs text-[#525866]">
                ¿Creaste un espacio antes del sistema de cuentas? Ingresa tu
                código anterior y PIN para reclamar tu perfil con todo tu
                historial intacto.
              </p>

              <form onSubmit={handleLegacyPreview} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
                      Código anterior
                    </label>
                    <input
                      type="text"
                      value={legacyCode}
                      onChange={(e) => {
                        setLegacyCode(e.target.value.toUpperCase());
                        setLegacyPreview(null);
                      }}
                      placeholder="DUO-XXXXXX"
                      className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] text-sm font-mono uppercase"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
                      PIN (si tenía)
                    </label>
                    <input
                      type="password"
                      value={legacyPin}
                      onChange={(e) => {
                        setLegacyPin(e.target.value);
                        setLegacyPreview(null);
                      }}
                      placeholder="Opcional si es antiguo"
                      className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] text-sm font-mono"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-semibold text-[#111315] cursor-pointer"
                >
                  {loading ? "Buscando..." : "Buscar perfiles disponibles"}
                </button>
              </form>

              {legacyPreview && (
                <div className="p-4 rounded-lg bg-[#F6F7F8] border border-[#E5E7EB] space-y-3">
                  <div>
                    <p className="text-sm font-semibold text-[#111315]">
                      {legacyPreview.session_name}
                    </p>
                    <p className="text-xs text-[#525866]">
                      Selecciona cuál perfil es el tuyo para vincularlo a tu
                      cuenta:
                    </p>
                  </div>
                  <div className="space-y-2">
                    {legacyPreview.unclaimed_members.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        disabled={loading}
                        onClick={() => handleLegacyClaim(m.id)}
                        className="w-full p-3 rounded-lg bg-white border border-[#D1D5DB] hover:border-[#00A884] flex items-center justify-between text-sm font-semibold cursor-pointer transition"
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-xs"
                            style={{ backgroundColor: m.avatar_color }}
                          />
                          Soy {m.name}
                        </span>
                        <span className="text-xs text-[#00A884]">
                          Vincular perfil →
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
