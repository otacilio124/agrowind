import { useEffect, useState } from "react";
import {
  CheckCircle2,
  CloudSun,
  Phone,
  RefreshCw,
  Save,
  Settings as SettingsIcon,
  UserRound,
  Users,
} from "lucide-react";

import { listTeamRequest, updateTeamMemberRequest } from "../api/auth";
import {
  getWeatherSettingsRequest,
  refreshWeatherNowRequest,
  updateWeatherSettingsRequest,
} from "../api/weather";
import IconInput from "../components/IconInput";
import { useAuth } from "../context/AuthContext";

const ROLE_OPTIONS = [
  { value: "gestor", label: "Gestor" },
  { value: "operador", label: "Operador de campo" },
];

const WEATHER_INTERVAL_OPTIONS = [
  { value: 15, label: "15 minutos" },
  { value: 30, label: "30 minutos" },
  { value: 60, label: "1 hora" },
  { value: 120, label: "2 horas" },
  { value: 180, label: "3 horas" },
  { value: 360, label: "6 horas" },
  { value: 720, label: "12 horas" },
  { value: 1440, label: "24 horas" },
];

function formatDateTime(isoString) {
  if (!isoString) return "Nunca";
  return new Date(isoString).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function SettingsPage() {
  const { user, updateUser } = useAuth();

  const [form, setForm] = useState({ first_name: "", last_name: "", whatsapp_number: "" });
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const [team, setTeam] = useState([]);
  const [teamError, setTeamError] = useState("");
  const isManager = user?.role === "gestor";

  const [weatherSettings, setWeatherSettings] = useState(null);
  const [weatherInterval, setWeatherInterval] = useState(180);
  const [weatherSaving, setWeatherSaving] = useState(false);
  const [weatherRefreshing, setWeatherRefreshing] = useState(false);
  const [weatherMessage, setWeatherMessage] = useState("");
  const [weatherError, setWeatherError] = useState("");

  useEffect(() => {
    if (user) {
      setForm({
        first_name: user.first_name || "",
        last_name: user.last_name || "",
        whatsapp_number: user.whatsapp_number || "",
      });
    }
  }, [user]);

  useEffect(() => {
    listTeamRequest()
      .then(({ data }) => setTeam(data.results ?? data))
      .catch(() => setTeamError("Não foi possível carregar a equipe."));
  }, []);

  useEffect(() => {
    getWeatherSettingsRequest()
      .then(({ data }) => {
        setWeatherSettings(data);
        setWeatherInterval(data.weather_fetch_interval_minutes);
      })
      .catch(() => setWeatherError("Não foi possível carregar as configurações de clima."));
  }, []);

  const handleWeatherIntervalSave = async () => {
    setWeatherSaving(true);
    setWeatherMessage("");
    setWeatherError("");
    try {
      const { data } = await updateWeatherSettingsRequest({
        weather_fetch_interval_minutes: weatherInterval,
      });
      setWeatherSettings(data);
      setWeatherMessage("Intervalo de atualização salvo com sucesso.");
    } catch {
      setWeatherError("Não foi possível salvar o intervalo de atualização.");
    } finally {
      setWeatherSaving(false);
    }
  };

  const handleWeatherRefreshNow = async () => {
    setWeatherRefreshing(true);
    setWeatherMessage("");
    setWeatherError("");
    try {
      const { data } = await refreshWeatherNowRequest();
      setWeatherSettings((prev) => ({ ...prev, weather_last_fetched_at: data.weather_last_fetched_at }));
      setWeatherMessage(`Clima atualizado agora: ${data.updated_readings} previsões salvas.`);
    } catch (err) {
      if (err?.response?.status === 429) {
        setWeatherError(err.response.data?.detail || "Aguarde um momento antes de atualizar novamente.");
      } else {
        setWeatherError("Não foi possível atualizar o clima agora.");
      }
    } finally {
      setWeatherRefreshing(false);
    }
  };

  const handleRoleChange = async (memberId, role) => {
    setTeamError("");
    try {
      const { data } = await updateTeamMemberRequest(memberId, { role });
      setTeam((prev) => prev.map((member) => (member.id === memberId ? data : member)));
    } catch {
      setTeamError("Não foi possível atualizar a função deste usuário.");
    }
  };

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setSuccess("");
    setError("");
    try {
      await updateUser({
        first_name: form.first_name,
        last_name: form.last_name,
        whatsapp_number: form.whatsapp_number.replace(/\D/g, ""),
      });
      setSuccess("Configurações salvas com sucesso.");
    } catch (err) {
      const data = err?.response?.data;
      if (data && typeof data === "object") {
        const firstError = Object.values(data).flat()[0];
        setError(firstError || "Não foi possível salvar as configurações.");
      } else {
        setError("Não foi possível salvar as configurações.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <div className="rounded-2xl bg-atmosfera/10 p-3 text-atmosfera">
          <SettingsIcon size={24} />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Configurações</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Gerencie seus dados e o número de WhatsApp usado para receber alertas.
          </p>
        </div>
      </div>

      <div className="card max-w-xl p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold">Perfil e notificações</h2>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="label-field" htmlFor="email">
              E-mail
            </label>
            <IconInput icon={UserRound} id="email" value={user?.email || ""} disabled readOnly />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Os alertas por e-mail são enviados para este endereço.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-field" htmlFor="first_name">
                Nome
              </label>
              <IconInput
                icon={UserRound}
                id="first_name"
                value={form.first_name}
                onChange={handleChange("first_name")}
                placeholder="Ana"
              />
            </div>
            <div>
              <label className="label-field" htmlFor="last_name">
                Sobrenome
              </label>
              <IconInput
                icon={UserRound}
                id="last_name"
                value={form.last_name}
                onChange={handleChange("last_name")}
                placeholder="Silva"
              />
            </div>
          </div>

          <div>
            <label className="label-field" htmlFor="whatsapp_number">
              Número do WhatsApp
            </label>
            <IconInput
              icon={Phone}
              id="whatsapp_number"
              value={form.whatsapp_number}
              onChange={handleChange("whatsapp_number")}
              placeholder="5511999998888"
              inputMode="numeric"
            />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Informe com código do país e DDD, somente números (ex: 55 + DDD + número =
              5511999998888). Usado para enviar os alertas configurados via WhatsApp.
            </p>
          </div>

          {error && (
            <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400">
              {error}
            </p>
          )}

          {success && (
            <p className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-400">
              <CheckCircle2 size={16} />
              {success}
            </p>
          )}

          <button type="submit" disabled={saving} className="btn-primary">
            <Save size={18} />
            {saving ? "Salvando..." : "Salvar alterações"}
          </button>
        </form>
      </div>

      <div className="card max-w-xl p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Users size={18} className="text-atmosfera" />
          <h2 className="font-display text-lg font-semibold">Equipe</h2>
        </div>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isManager
            ? "Defina a função de cada membro da organização."
            : "Membros da sua organização e suas funções."}
        </p>

        {teamError && (
          <p className="mt-3 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400">
            {teamError}
          </p>
        )}

        <div className="mt-4 space-y-2">
          {team.map((member) => (
            <div key={member.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-900/5 px-3 py-2.5 dark:bg-slate-800/40">
              <div>
                <p className="font-display text-sm font-semibold leading-tight">
                  {member.first_name || member.email} {member.last_name}
                </p>
                <p className="truncate text-xs leading-tight text-slate-500 dark:text-slate-400">{member.email}</p>
              </div>

              {isManager && member.id !== user?.id ? (
                <select
                  className="input-field w-auto"
                  value={member.role}
                  onChange={(event) => handleRoleChange(member.id, event.target.value)}
                >
                  {ROLE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="whitespace-nowrap rounded-full bg-slate-900/5 px-2.5 py-1 text-xs font-semibold text-slate-500 dark:bg-slate-800/60 dark:text-slate-300">
                  {member.role_display}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="card max-w-xl p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <CloudSun size={18} className="text-atmosfera" />
          <h2 className="font-display text-lg font-semibold">Atualização do clima (Open-Meteo)</h2>
        </div>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Defina a frequência das buscas automáticas de previsão do tempo ou force uma atualização
          imediata para todos os talhões da sua organização.
        </p>

        <div className="mt-4 space-y-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Última atualização: {formatDateTime(weatherSettings?.weather_last_fetched_at)}
          </p>

          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="label-field" htmlFor="weather_interval">
                Intervalo de atualização automática
              </label>
              <select
                id="weather_interval"
                className="input-field w-auto"
                value={weatherInterval}
                onChange={(event) => setWeatherInterval(Number(event.target.value))}
                disabled={!isManager}
              >
                {WEATHER_INTERVAL_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {isManager && (
              <button
                type="button"
                onClick={handleWeatherIntervalSave}
                disabled={weatherSaving}
                className="btn-secondary"
              >
                <Save size={18} />
                {weatherSaving ? "Salvando..." : "Salvar intervalo"}
              </button>
            )}

            <button
              type="button"
              onClick={handleWeatherRefreshNow}
              disabled={weatherRefreshing}
              className="btn-primary"
            >
              <RefreshCw size={18} className={weatherRefreshing ? "animate-spin" : ""} />
              {weatherRefreshing ? "Atualizando..." : "Atualizar agora"}
            </button>
          </div>

          {!isManager && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Apenas gestores podem alterar o intervalo de atualização automática.
            </p>
          )}

          {weatherError && (
            <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400">
              {weatherError}
            </p>
          )}

          {weatherMessage && (
            <p className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-400">
              <CheckCircle2 size={16} />
              {weatherMessage}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
