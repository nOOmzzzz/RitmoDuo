import { AlertTriangle, BellRing } from "lucide-react";
import { PartnerAlert } from "@/types/wellnessTypes";

interface PartnerAlertsBannerProps {
  alerts: PartnerAlert[];
}

export function PartnerAlertsBanner({ alerts }: PartnerAlertsBannerProps) {
  if (alerts.length === 0) return null;

  return (
    <section className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-amber-950">
          <BellRing className="w-4 h-4 text-amber-600 shrink-0" />
          <h2 className="font-semibold text-sm">
            Alertas de rutina sobre tu compañero/a ({alerts.length})
          </h2>
        </div>
        <span className="text-[11px] font-mono uppercase tracking-wider text-amber-800">
          Seguimiento semanal
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {alerts.map((alert) => {
          const isOverdue = alert.severity === "overdue";
          return (
            <div
              key={alert.id}
              className={`flex items-start gap-2.5 p-3 rounded-lg border text-xs sm:text-sm ${
                isOverdue
                  ? "bg-red-50 border-red-200 text-red-900"
                  : "bg-white border-amber-200 text-amber-950"
              }`}
            >
              <AlertTriangle
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  isOverdue ? "text-red-600" : "text-amber-600"
                }`}
              />
              <div className="space-y-0.5">
                <p className="font-semibold leading-snug">{alert.message}</p>
                <p className="text-xs opacity-80">
                  {isOverdue
                    ? "Día programado sin registro. Escríbele para motivarle."
                    : "Se limpia automáticamente en cuanto suba su registro."}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
