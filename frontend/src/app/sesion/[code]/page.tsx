"use client";

import { useParams, useRouter } from "next/navigation";
import { ActivityFeedSection } from "@/components/dashboard/activityFeedSection";
import { ActivityLogComposer } from "@/components/dashboard/activityLogComposer";
import { ComparisonCard } from "@/components/dashboard/comparisonCard";
import { DashboardHeader } from "@/components/dashboard/dashboardHeader";
import { GoalsSection } from "@/components/dashboard/goalsSection";
import { MemberOverviewGrid } from "@/components/dashboard/memberOverviewGrid";
import { PartnerAlertsBanner } from "@/components/dashboard/partnerAlertsBanner";
import { SessionUnlockCard } from "@/components/dashboard/sessionUnlockCard";
import { WeeklyRoutinesSection } from "@/components/dashboard/weeklyRoutinesSection";
import { useSessionDashboard } from "@/hooks/useSessionDashboard";

export default function SessionDashboardPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const code = (params?.code || "").toUpperCase();

  const {
    summary,
    goals,
    routines,
    logs,
    members,
    activeMember,
    activeMemberId,
    partnerAlerts,
    loading,
    syncing,
    needsAuth,
    error,
    setError,
    loadAll,
    unlockSession,
    selectActiveMember,
    updateLogInList,
  } = useSessionDashboard(code);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F7F8] flex items-center justify-center">
        <div className="w-full max-w-6xl px-6 space-y-4 animate-pulse">
          <div className="h-14 bg-white rounded-xl border border-[#E5E7EB]" />
          <div className="h-44 bg-white rounded-xl border border-[#E5E7EB]" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="h-36 bg-white rounded-xl border border-[#E5E7EB]" />
            <div className="h-36 bg-white rounded-xl border border-[#E5E7EB]" />
          </div>
        </div>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <SessionUnlockCard
        code={code}
        onUnlock={unlockSession}
        onBackHome={() => router.push("/")}
      />
    );
  }

  if (!summary) {
    return (
      <div className="min-h-screen bg-[#F6F7F8] flex flex-col items-center justify-center px-4 text-center space-y-4">
        <p className="text-lg font-semibold text-[#111315]">
          {error || "Sesión no encontrada"}
        </p>
        <button
          onClick={() => router.push("/")}
          className="px-4 py-2 rounded-lg bg-[#111315] text-white text-sm font-medium cursor-pointer"
        >
          Volver al inicio
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F7F8] text-[#111315] pb-16">
      <DashboardHeader
        sessionName={summary.session.name}
        code={code}
        members={members}
        activeMemberId={activeMemberId}
        syncing={syncing}
        onSelectMember={selectActiveMember}
        onRefresh={() => loadAll(true)}
        onExit={() => router.push("/")}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-5">
        {error && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <PartnerAlertsBanner alerts={partnerAlerts} />

        <ComparisonCard
          code={code}
          session={summary.session}
          comparison={summary.comparison}
          onUpdated={() => loadAll(false)}
          onError={setError}
        />

        <MemberOverviewGrid
          code={code}
          membersSummary={summary.members_summary}
          activeMemberId={activeMemberId}
          onPartnerJoined={async () => {
            await loadAll(false);
          }}
          onError={setError}
        />

        <WeeklyRoutinesSection
          code={code}
          today={summary.today}
          routines={routines}
          members={members}
          activeMember={activeMember}
          activeMemberId={activeMemberId}
          onChanged={() => loadAll(false)}
          onError={setError}
        />

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <ActivityLogComposer
            code={code}
            goals={goals}
            activeMember={activeMember}
            activeMemberId={activeMemberId}
            onCreated={() => loadAll(false)}
            onError={setError}
          />
          <GoalsSection
            code={code}
            goals={goals}
            members={members}
            activeMember={activeMember}
            activeMemberId={activeMemberId}
            onChanged={() => loadAll(false)}
            onError={setError}
          />
        </section>

        <ActivityFeedSection
          code={code}
          today={summary.today}
          logs={logs}
          members={members}
          onLogCheered={updateLogInList}
          onLogDeleted={() => loadAll(false)}
          onError={setError}
        />
      </main>
    </div>
  );
}
