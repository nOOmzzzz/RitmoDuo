"use client";

import { useEffect, useState } from "react";
import { ArrowRight, LogIn, UserPlus } from "lucide-react";
import { authClient } from "@/lib/authClient";

type SocialProviderId = "google" | "microsoft" | "apple";

interface ProviderAvailability {
  google: boolean;
  microsoft: boolean;
  apple: boolean;
}

interface BetterAuthCardProps {
  migrateCode?: string | null;
  onAuthenticated: () => void;
}

const PROVIDER_ENV_HINT: Record<SocialProviderId, { label: string; vars: string }> = {
  google: {
    label: "Google",
    vars: "GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET",
  },
  microsoft: {
    label: "Microsoft",
    vars: "MICROSOFT_CLIENT_ID y MICROSOFT_CLIENT_SECRET",
  },
  apple: {
    label: "Apple",
    vars: "APPLE_CLIENT_ID y APPLE_CLIENT_SECRET",
  },
};

export function BetterAuthCard({
  migrateCode,
  onAuthenticated,
}: BetterAuthCardProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<SocialProviderId | null>(
    null
  );
  const [providers, setProviders] = useState<ProviderAvailability | null>(null);
  const [error, setError] = useState<string | null>(null);

  const callbackURL = migrateCode
    ? `/tablero?migrate=${encodeURIComponent(migrateCode)}`
    : "/tablero";

  useEffect(() => {
    fetch("/api/providers")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setProviders(data);
      })
      .catch(() => {
        // ignore transient error
      });
  }, []);

  async function handleSocialSignIn(provider: SocialProviderId) {
    setError(null);
    if (providers && !providers[provider]) {
      const hint = PROVIDER_ENV_HINT[provider];
      setError(
        `El acceso con ${hint.label} está listo en el código: agrega ${hint.vars} en las variables de entorno de Vercel para activarlo.`
      );
      return;
    }

    setSocialLoading(provider);
    try {
      const res = await authClient.signIn.social({
        provider,
        callbackURL,
      });
      if (res?.error) {
        setError(
          res.error.message ||
            `No se pudo iniciar sesión con ${PROVIDER_ENV_HINT[provider].label}.`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al conectar con el proveedor."
      );
    } finally {
      setSocialLoading(null);
    }
  }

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

        <div className="grid grid-cols-2 gap-1 p-1 bg-[#F3F4F6] rounded-lg mb-5">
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

        {/* Social Sign-In Row: Google, Microsoft, Apple */}
        <div className="grid grid-cols-3 gap-2.5 mb-5">
          <button
            type="button"
            onClick={() => handleSocialSignIn("google")}
            disabled={socialLoading !== null || loading}
            className="py-2.5 px-3 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F6F7F8] text-xs font-semibold text-[#111315] flex items-center justify-center gap-2 transition cursor-pointer active:scale-[0.99]"
          >
            <img
              src="https://cdn.simpleicons.org/google"
              alt=""
              aria-hidden="true"
              className="w-4 h-4 shrink-0"
            />
            <span>{socialLoading === "google" ? "..." : "Google"}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSocialSignIn("microsoft")}
            disabled={socialLoading !== null || loading}
            className="py-2.5 px-3 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F6F7F8] text-xs font-semibold text-[#111315] flex items-center justify-center gap-2 transition cursor-pointer active:scale-[0.99]"
          >
            <span
              aria-hidden="true"
              className="grid grid-cols-2 gap-[1.5px] w-3.5 h-3.5 shrink-0"
            >
              <span className="bg-[#F25022] rounded-[1px]" />
              <span className="bg-[#7FBA00] rounded-[1px]" />
              <span className="bg-[#00A4EF] rounded-[1px]" />
              <span className="bg-[#FFB900] rounded-[1px]" />
            </span>
            <span>{socialLoading === "microsoft" ? "..." : "Microsoft"}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSocialSignIn("apple")}
            disabled={socialLoading !== null || loading}
            className="py-2.5 px-3 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F6F7F8] text-xs font-semibold text-[#111315] flex items-center justify-center gap-2 transition cursor-pointer active:scale-[0.99]"
          >
            <img
              src="https://cdn.simpleicons.org/apple/111315"
              alt=""
              aria-hidden="true"
              className="w-4 h-4 shrink-0"
            />
            <span>{socialLoading === "apple" ? "..." : "Apple"}</span>
          </button>
        </div>

        <div className="relative flex items-center mb-5">
          <div className="flex-grow border-t border-[#E5E7EB]" />
          <span className="px-3 text-[11px] font-medium uppercase tracking-wider text-[#525866]">
            o con tu correo
          </span>
          <div className="flex-grow border-t border-[#E5E7EB]" />
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 text-xs leading-relaxed">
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
            disabled={loading || socialLoading !== null}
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
