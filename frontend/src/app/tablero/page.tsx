"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ActivityFeedSection } from "@/components/dashboard/activityFeedSection";
import { ActivityLogComposer } from "@/components/dashboard/activityLogComposer";
import { ComparisonCard } from "@/components/dashboard/comparisonCard";
import { DashboardHeader } from "@/components/dashboard/dashboardHeader";
import { GoalsSection } from "@/components/dashboard/goalsSection";
import { MemberOverviewGrid } from "@/components/dashboard/memberOverviewGrid";
import { PartnerAlertsBanner } from "@/components/dashboard/partnerAlertsBanner";
import { WeeklyRoutinesSection } from "@/components/dashboard/weeklyRoutinesSection";
import { WorkspaceSetupCard } from "@/components/dashboard/workspaceSetupCard";
import { useUserWorkspace } from "@/hooks/useUserWorkspace";
import { authClient } from "@/lib/authClient";

function TableroContent() {
  const searchParams = useSearchParams();
  const migrateCode = searchParams.get("migrate");
  const { data: authSession, isPending: authPending } = authClient.useSession();
  const [signingOut, setSigningOut] = useState(false);

  const {
    workspace,
    code,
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
    unauthorized,
    error,
    setError,
    loadAll,
    updateLogInList,
  } = useUserWorkspace(!signingOut && !authPending && Boolean(authSession?.user));

  useEffect(() => {
    if (signingOut) return;
    if ((!authPending && !authSession?.user) || unauthorized) {
      const dest = migrateCode
        ? `/?migrate=${encodeURIComponent(migrateCode)}`
        : "/";
      window.location.replace(dest);
    }
  }, [signingOut, authPending, authSession, unauthorized, migrateCode]);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
    } finally {
      window.location.replace("/");
    }
  }

  if (signingOut || authPending || loading) {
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

  if (!authSession?.user) {
    return null;
  }

  if (!workspace?.linked || !summary) {
    return (
      <WorkspaceSetupCard
        userName={authSession.user.name || "Integrante"}
        initialMigrateCode={migrateCode}
        onLinked={() => loadAll(false)}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F7F8] text-[#111315] pb-16">
      <DashboardHeader
        sessionName={summary.session.name}
        code={code}
        members={members}
        activeMember={activeMember}
        syncing={syncing}
        onRefresh={() => loadAll(true)}
        onSignOut={handleSignOut}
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

export default function TableroPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F6F7F8]" />}>
      <TableroContent />
    </Suspense>
  );
}
