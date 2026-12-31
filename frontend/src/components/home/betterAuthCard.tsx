"use client";

import { useState } from "react";
import { ArrowRight, LogIn, UserPlus } from "lucide-react";
import { authClient } from "@/lib/authClient";

interface BetterAuthCardProps {
  migrateCode?: string | null;
  onAuthenticated: () => void;
}

export function BetterAuthCard({
  migrateCode,
  onAuthenticated,
}: BetterAuthCardProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "signup") {
        const res = await authClient.signUp.email({
          name: name.trim(),
          email: email.trim(),
          password,
        });
        if (res.error) {
          setError(res.error.message || "No se pudo crear la cuenta.");
          return;
        }
      } else {
        const res = await authClient.signIn.email({
          email: email.trim(),
          password,
        });
        if (res.error) {
          setError("Correo o contraseña incorrectos.");
          return;
        }
      }
      onAuthenticated();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error de autenticación."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="lg:col-span-6">
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-7 shadow-[0_1px_2px_rgba(17,19,21,0.04)]">
        {migrateCode && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs">
            Inicia sesión o crea tu cuenta para vincular tu espacio anterior{" "}
            <span className="font-mono font-semibold">{migrateCode}</span>.
          </div>
        )}

        <div className="grid grid-cols-2 gap-1 p-1 bg-[#F3F4F6] rounded-lg mb-6">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
            }}
            className={`py-2 px-3 rounded-md text-sm font-medium flex items-center justify-center gap-2 transition cursor-pointer ${
              mode === "signin"
                ? "bg-white text-[#111315] shadow-xs"
                : "text-[#525866] hover:text-[#111315]"
            }`}
          >
            <LogIn className="w-4 h-4" />
            Iniciar sesión
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
            className={`py-2 px-3 rounded-md text-sm font-medium flex items-center justify-center gap-2 transition cursor-pointer ${
              mode === "signup"
                ? "bg-white text-[#111315] shadow-xs"
                : "text-[#525866] hover:text-[#111315]"
            }`}
          >
            <UserPlus className="w-4 h-4" />
            Crear cuenta
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
                Tu nombre
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Ana"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D1D5DB] bg-white focus:outline-none focus:ring-2 focus:ring-[#00A884]/25 focus:border-[#00A884] text-sm text-[#111315]"
                required
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
              Correo electrónico
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D1D5DB] bg-white focus:outline-none focus:ring-2 focus:ring-[#00A884]/25 focus:border-[#00A884] text-sm text-[#111315]"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
              Contraseña
            </label>
            <input
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D1D5DB] bg-white focus:outline-none focus:ring-2 focus:ring-[#00A884]/25 focus:border-[#00A884] text-sm text-[#111315]"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-2.5 px-4 rounded-lg bg-[#111315] hover:bg-[#262A30] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap active:scale-[0.99]"
          >
            {loading
              ? "Procesando..."
              : mode === "signin"
              ? "Entrar a mi tablero"
              : "Crear cuenta y continuar"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </section>
  );
}
