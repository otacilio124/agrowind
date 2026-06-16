import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";

const STATUS_STYLES = {
  ideal: { bar: "bg-safra", badge: "badge-ideal", label: "Ideal", icon: CheckCircle2 },
  atencao: { bar: "bg-alerta", badge: "badge-atencao", label: "Atenção", icon: AlertTriangle },
  inadequado: { bar: "bg-red-500", badge: "badge-inadequado", label: "Inadequado", icon: XCircle },
};

function formatHourLabel(timestamp) {
  return new Date(timestamp).toLocaleString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
  });
}

function formatShortHour(timestamp) {
  return new Date(timestamp).toLocaleString("pt-BR", { hour: "2-digit" }).replace(/\D/g, "") + "h";
}

export default function SprayTimeline({ hourly = [], hours = 48 }) {
  const slice = hourly.slice(0, hours);

  const nextIdeal = slice.find((item) => item.spray_window === "ideal");

  if (slice.length === 0) {
    return (
      <p className="text-sm text-slate-400">
        Sem dados horários disponíveis para montar a linha do tempo de pulverização.
      </p>
    );
  }

  return (
    <div>
      {nextIdeal ? (
        <p className="mb-3 flex items-center gap-2 text-sm text-slate-300">
          <CheckCircle2 size={16} className="text-safra" />
          <span>
            <span className="font-display font-semibold text-safra">Recomendação:</span> janela ideal para
            pulverização em {formatHourLabel(nextIdeal.timestamp)}.
          </span>
        </p>
      ) : (
        <p className="mb-3 flex items-center gap-2 text-sm text-slate-300">
          <AlertTriangle size={16} className="text-alerta" />
          <span>
            <span className="font-display font-semibold text-alerta">Atenção:</span> nenhuma janela ideal de
            pulverização identificada nas próximas {slice.length}h. Avalie condições de atenção com cautela.
          </span>
        </p>
      )}

      <div className="flex gap-[3px] overflow-x-auto pb-2">
        {slice.map((item, index) => {
          const status = STATUS_STYLES[item.spray_window] || { bar: "bg-slate-700", label: "Sem dados" };
          return (
            <div key={item.timestamp} className="flex min-w-[14px] flex-col items-center gap-1">
              <div
                className={`h-12 w-3 rounded-sm ${status.bar} transition`}
                title={`${formatHourLabel(item.timestamp)} — Delta-T ${item.delta_t ?? "—"} — ${status.label}`}
              />
              {index % 6 === 0 && (
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  {formatShortHour(item.timestamp)}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-3 text-xs">
        {Object.values(STATUS_STYLES).map((status) => {
          const Icon = status.icon;
          return (
            <span key={status.label} className={`${status.badge} flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold`}>
              <Icon size={13} />
              {status.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
