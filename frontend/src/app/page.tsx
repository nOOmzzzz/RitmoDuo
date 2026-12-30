"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { HomeHeader } from "@/components/home/homeHeader";
import { HomePitch } from "@/components/home/homePitch";
import { SessionAuthCard } from "@/components/home/sessionAuthCard";
import { saveSessionToken } from "@/services/wellnessApi";
import { DuoSession, StoredSession } from "@/types/wellnessTypes";

export default function HomePage() {
  const router = useRouter();
  const [lastSession, setLastSession] = useState<StoredSession | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("ritmoduo_last_session");
      if (raw) {
        setLastSession(JSON.parse(raw));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function handleSessionReady(
    session: DuoSession,
    memberId: number,
    memberName: string,
    accessToken: string
  ) {
    const payload: StoredSession = {
      code: session.code,
      sessionName: session.name,
      memberId,
      memberName,
    };
    localStorage.setItem("ritmoduo_last_session", JSON.stringify(payload));
    localStorage.setItem(`ritmoduo_member_${session.code}`, String(memberId));
    saveSessionToken(session.code, accessToken);
    router.push(`/sesion/${session.code}`);
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F6F7F8] text-[#111315]">
      <HomeHeader
        lastSession={lastSession}
        onResume={(code) => router.push(`/sesion/${code}`)}
      />

      <main className="flex-1 flex items-center">
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 lg:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <HomePitch />
            <SessionAuthCard onSuccess={handleSessionReady} />
          </div>
        </div>
      </main>
    </div>
  );
}
