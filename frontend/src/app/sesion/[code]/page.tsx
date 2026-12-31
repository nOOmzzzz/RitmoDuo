"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { authClient } from "@/lib/authClient";

export default function LegacySessionRedirectPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const code = (params?.code || "").toUpperCase();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (isPending) return;
    if (session?.user) {
      router.replace(`/tablero?migrate=${encodeURIComponent(code)}`);
    } else {
      router.replace(`/?migrate=${encodeURIComponent(code)}`);
    }
  }, [isPending, session, router, code]);

  return (
    <div className="min-h-screen bg-[#F6F7F8] flex items-center justify-center text-sm text-[#525866]">
      Redirigiendo a tu acceso seguro...
    </div>
  );
}
