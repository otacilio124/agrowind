import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Bell, Bug, CheckCircle2, Clock, CloudRain, Droplets, Plus, Power, Snowflake, Sun, Trash2, Wind } from "lucide-react";

import { createAlert, deleteAlert, listAlerts, listNotifications, updateAlert } from "../api/alerts";
import { listPlots } from "../api/farms";
import { useAuth } from "../context/AuthContext";

const RULE_TYPES = [
  { value: "rain_threshold", label: "Limite de chuva", icon: CloudRain },
  { value: "wind_high", label: "Vento forte", icon: Wind },
  { value: "spray_window", label: "Janela de pulverização", icon: Sun },
  { value: "frost_risk", label: "Risco de geada", icon: Snowflake },
  { value: "disease_risk", label: "Risco de doenças fúngicas", icon: Bug },
  { value: "water_deficit", label: "Déficit hídrico (irrigação)", icon: Droplets },
];

const CHANNELS = [
  { value: "email", label: "E-mail" },
  { value: "whatsapp", label: "WhatsApp" },
];

const emptyForm = {
  plot: "",
  rule_type: "rain_threshold",
  threshold: "",
  start_hour: "6",
  channel: "email",
};

function ruleIcon(ruleType) {
  return RULE_TYPES.find((rule) => rule.value === ruleType)?.icon ?? Bell;
}

export default function AlertsPage() {
  const { user } = useAuth();
  const [plots, setPlots] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [plotsRes, alertsRes, notificationsRes] = await Promise.all([
        listPlots(),
        listAlerts(),
        listNotifications(),
      ]);
      const plotData = plotsRes.data.results ?? plotsRes.data;
      const plotFeatures = plotData.features ?? plotData;
      setPlots(plotFeatures);

      const alertData = alertsRes.data.results ?? alertsRes.data;
      setAlerts(alertData);

      const notificationData = notificationsRes.data.results ?? notificationsRes.data;
      setNotifications(notificationData);

      if (plotFeatures.length > 0) {
        setForm((prev) => ({
          ...prev,
          plot: prev.plot || String(plotFeatures[0].id ?? plotFeatures[0].properties?.id),
        }));
      }
    } catch {
      setError("Não foi possível carregar os alertas.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const payload = {
        plot: Number(form.plot),
        rule_type: form.rule_type,
        channel: form.channel,
        enabled: true,
      };
      if (form.rule_type === "rain_threshold") {
        payload.threshold = Number(form.threshold);
        payload.start_hour = Number(form.start_hour);
      } else if (form.rule_type === "wind_high") {
        payload.threshold = Number(form.threshold);
      } else if (["frost_risk", "disease_risk", "water_deficit"].includes(form.rule_type)) {
        payload.threshold = form.threshold === "" ? null : Number(form.threshold);
      }

      await createAlert(payload);
      setForm((prev) => ({ ...emptyForm, plot: prev.plot }));
      setSuccess(
        `Alerta criado! Uma notificação de teste foi enviada por ${
          CHANNELS.find((c) => c.value === payload.channel)?.label
        }.`
      );
      await loadData();
    } catch {
      setError("Não foi possível criar o alerta. Verifique os campos do formulário.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (alert) => {
    try {
      await updateAlert(alert.id, { ...alert, enabled: !alert.enabled });
      await loadData();
    } catch {
      setError("Não foi possível atualizar o alerta.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Remover esta regra de alerta?")) return;
    try {
      await deleteAlert(id);
      await loadData();
    } catch {
      setError("Não foi possível remover o alerta.");
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <div className="rounded-2xl bg-alerta/10 p-3 text-alerta">
          <Bell size={24} />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Alertas</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Configure regras automáticas. O AgroWind avalia as condições a cada hora e notifica
            quando o cenário exigir ação.
          </p>
        </div>
      </div>

      <div className="card p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold">Nova regra de alerta</h2>

        {plots.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">
            Cadastre uma propriedade e desenhe ao menos um talhão antes de criar alertas.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="label-field" htmlFor="plot">
                Talhão
              </label>
              <select id="plot" className="input-field" value={form.plot} onChange={handleChange("plot")}>
                {plots.map((plot) => {
                  const props = plot.properties || plot;
                  const id = plot.id ?? props.id;
                  return (
                    <option key={id} value={id}>
                      {props.name} ({props.property_name})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="label-field" htmlFor="rule_type">
                Tipo de regra
              </label>
              <select
                id="rule_type"
                className="input-field"
                value={form.rule_type}
                onChange={handleChange("rule_type")}
              >
                {RULE_TYPES.map((rule) => (
                  <option key={rule.value} value={rule.value}>
                    {rule.label}
                  </option>
                ))}
              </select>
            </div>

            {form.rule_type === "rain_threshold" && (
              <>
                <div>
                  <label className="label-field" htmlFor="threshold">
                    Limite de chuva (mm)
                  </label>
                  <input
                    id="threshold"
                    type="number"
                    min="0"
                    step="0.5"
                    required
                    className="input-field"
                    value={form.threshold}
                    onChange={handleChange("threshold")}
                    placeholder="20"
                  />
                </div>
                <div>
                  <label className="label-field" htmlFor="start_hour">
                    A partir das (h)
                  </label>
                  <input
                    id="start_hour"
                    type="number"
                    min="0"
                    max="23"
                    required
                    className="input-field"
                    value={form.start_hour}
                    onChange={handleChange("start_hour")}
                  />
                </div>
              </>
            )}

            {form.rule_type === "wind_high" && (
              <div>
                <label className="label-field" htmlFor="threshold-wind">
                  Limite de rajada (km/h)
                </label>
                <input
                  id="threshold-wind"
                  type="number"
                  min="0"
                  step="1"
                  required
                  className="input-field"
                  value={form.threshold}
                  onChange={handleChange("threshold")}
                  placeholder="40"
                />
              </div>
            )}

            {form.rule_type === "frost_risk" && (
              <div>
                <label className="label-field" htmlFor="threshold-frost">
                  Temperatura mínima (°C)
                </label>
                <input
                  id="threshold-frost"
                  type="number"
                  step="0.5"
                  className="input-field"
                  value={form.threshold}
                  onChange={handleChange("threshold")}
                  placeholder="3 (padrão)"
                />
              </div>
            )}

            {form.rule_type === "disease_risk" && (
              <div>
                <label className="label-field" htmlFor="threshold-disease">
                  Umidade mínima (%)
                </label>
                <input
                  id="threshold-disease"
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  className="input-field"
                  value={form.threshold}
                  onChange={handleChange("threshold")}
                  placeholder="80 (padrão)"
                />
              </div>
            )}

            {form.rule_type === "water_deficit" && (
              <div>
                <label className="label-field" htmlFor="threshold-water">
                  Déficit hídrico em 7 dias (mm)
                </label>
                <input
                  id="threshold-water"
                  type="number"
                  min="0"
                  step="1"
                  className="input-field"
                  value={form.threshold}
                  onChange={handleChange("threshold")}
                  placeholder="20 (padrão)"
                />
              </div>
            )}

            <div>
              <label className="label-field" htmlFor="channel">
                Canal de notificação
              </label>
              <select id="channel" className="input-field" value={form.channel} onChange={handleChange("channel")}>
                {CHANNELS.map((channel) => (
                  <option key={channel.value} value={channel.value}>
                    {channel.label}
                  </option>
                ))}
              </select>
              {form.channel === "whatsapp" && !user?.whatsapp_number && (
                <p className="mt-1 flex items-center gap-1 text-xs text-amber-500">
                  <AlertTriangle size={13} />
                  Cadastre seu número em{" "}
                  <Link to="/configuracoes" className="underline">
                    Configurações
                  </Link>{" "}
                  para receber por WhatsApp.
                </p>
              )}
            </div>

            <div className="flex items-end sm:col-span-2 lg:col-span-4">
              <button type="submit" disabled={saving} className="btn-primary">
                <Plus size={18} />
                {saving ? "Salvando..." : "Criar alerta"}
              </button>
            </div>
          </form>
        )}

        {error && (
          <p className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400">
            {error}
          </p>
        )}

        {success && (
          <p className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-400">
            <CheckCircle2 size={16} />
            {success}
          </p>
        )}
      </div>

      <div>
        <h2 className="font-display text-lg font-semibold">Regras configuradas</h2>

        {loading ? (
          <p className="mt-3 text-sm text-slate-400">Carregando...</p>
        ) : alerts.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">Nenhuma regra de alerta criada ainda.</p>
        ) : (
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {alerts.map((alert) => {
              const Icon = ruleIcon(alert.rule_type);
              return (
                <div key={alert.id} className="card p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <div className="rounded-xl bg-slate-900/5 p-2 text-atmosfera dark:bg-slate-800/60">
                        <Icon size={18} />
                      </div>
                      <div>
                        <h3 className="font-display font-bold">{alert.rule_type_display}</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">{alert.plot_name}</p>
                      </div>
                    </div>
                    <span
                      className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
                        alert.enabled ? "badge-ideal" : "border border-slate-600 text-slate-400"
                      }`}
                    >
                      {alert.enabled ? "Ativo" : "Inativo"}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1 text-sm text-slate-400">
                    {alert.rule_type === "rain_threshold" && (
                      <p>
                        Chuva ≥ {alert.threshold} mm a partir das {String(alert.start_hour).padStart(2, "0")}h
                      </p>
                    )}
                    {alert.rule_type === "wind_high" && <p>Rajada ≥ {alert.threshold} km/h</p>}
                    {alert.rule_type === "spray_window" && <p>Notifica ao surgir janela ideal nas próximas 24h</p>}
                    {alert.rule_type === "frost_risk" && (
                      <p>Temperatura ≤ {alert.threshold ?? 3}°C nas próximas 48h</p>
                    )}
                    {alert.rule_type === "disease_risk" && (
                      <p>≥4h consecutivas com umidade ≥ {alert.threshold ?? 80}% e 15-30°C</p>
                    )}
                    {alert.rule_type === "water_deficit" && (
                      <p>ET₀ - chuva ≥ {alert.threshold ?? 20} mm em 7 dias</p>
                    )}
                    <p>Canal: {CHANNELS.find((c) => c.value === alert.channel)?.label}</p>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button onClick={() => handleToggle(alert)} className="btn-ghost flex-1 text-sm">
                      <Power size={14} />
                      {alert.enabled ? "Desativar" : "Ativar"}
                    </button>
                    <button
                      onClick={() => handleDelete(alert.id)}
                      className="btn-ghost text-sm hover:border-red-400 hover:text-red-400"
                    >
                      <Trash2 size={14} />
                      Remover
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <h2 className="font-display text-lg font-semibold">Últimas notificações</h2>

        {notifications.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">
            Nenhuma notificação gerada ainda. A avaliação de alertas roda a cada hora.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {notifications.map((notification) => (
              <div key={notification.id} className="card flex items-start justify-between gap-3 p-4">
                <div>
                  <p className="text-sm text-slate-200">{notification.message}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {notification.plot_name} •{" "}
                    {new Date(notification.sent_at).toLocaleString("pt-BR")}
                  </p>
                </div>
                <span
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
                    notification.delivered ? "badge-ideal" : "border border-slate-600 text-slate-400"
                  }`}
                >
                  {notification.delivered ? <CheckCircle2 size={13} /> : <Clock size={13} />}
                  {notification.delivered ? "Entregue" : "Pendente"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
