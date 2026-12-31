"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { BetterAuthCard } from "@/components/home/betterAuthCard";
import { HomeHeader } from "@/components/home/homeHeader";
import { HomePitch } from "@/components/home/homePitch";
import { authClient } from "@/lib/authClient";

function HomeContent() {
  const searchParams = useSearchParams();
  const migrateCode = searchParams.get("migrate");
  const { data: session, isPending } = authClient.useSession();

  const targetUrl = migrateCode
    ? `/tablero?migrate=${encodeURIComponent(migrateCode)}`
    : "/tablero";

  function navigateToWorkspace() {
    window.location.assign(targetUrl);
  }

  useEffect(() => {
    if (!isPending && session?.user) {
      window.location.replace(targetUrl);
    }
  }, [isPending, session, targetUrl]);

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F6F7F8] text-[#111315]">
      <HomeHeader
        userName={session?.user?.name}
        onGoDashboard={navigateToWorkspace}
      />

      <main className="flex-1 flex items-center">
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 lg:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <HomePitch />
            <BetterAuthCard
              migrateCode={migrateCode}
              onAuthenticated={navigateToWorkspace}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F6F7F8]" />}>
      <HomeContent />
    </Suspense>
  );
}
