import { useEffect, useState } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CloudRain, Droplets, Ruler, SprayCan, Sprout, Sun } from "lucide-react";

import { getPlotForecast } from "../api/farms";
import SprayTimeline from "../components/SprayTimeline";
import WeatherCards from "../components/WeatherCards";

function formatDateLabel(value) {
  const [, month, day] = value.split("-");
  return `${day}/${month}`;
}

export default function PlotDashboardPage() {
  const { plotId } = useParams();

  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      try {
        const { data } = await getPlotForecast(plotId);
        if (active) setForecast(data);
      } catch {
        if (active) setError("Não foi possível carregar a previsão deste talhão.");
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [plotId]);

  if (loading) {
    return <p className="text-sm text-slate-400">Carregando previsão...</p>;
  }

  if (error) {
    return (
      <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400">
        {error}
      </p>
    );
  }

  const plot = forecast?.plot;
  const daily = forecast?.daily ?? [];

  return (
    <div className="space-y-6">
      <div>
        <Link
          to={plot ? `/propriedades` : "/propriedades"}
          className="inline-flex items-center gap-1.5 text-sm text-atmosfera hover:text-sky-400"
        >
          <ArrowLeft size={16} />
          Voltar para propriedades
        </Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl font-bold sm:text-3xl">{plot?.name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <Sprout size={15} />
                {plot?.crop || "Cultura não definida"}
              </span>
              <span className="flex items-center gap-1.5">
                <Ruler size={15} />
                {plot?.area_ha} ha
              </span>
            </p>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <Sun size={18} className="text-safra" />
          Condição atual
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Dados horários mais recentes vindos da Open-Meteo.
        </p>
        <div className="mt-4">
          <WeatherCards current={forecast?.current} />
        </div>
      </div>

      <div className="card p-5">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <SprayCan size={18} className="text-atmosfera" />
          Janela de pulverização (Delta-T)
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Classificação horária com base em Delta-T e velocidade do vento, para as próximas 48h.
        </p>
        <div className="mt-4">
          <SprayTimeline hourly={forecast?.hourly ?? []} />
        </div>
      </div>

      <div className="card p-5">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <CloudRain size={18} className="text-atmosfera" />
          Previsão de chuva e temperatura
        </h2>
        <p className="mt-1 text-sm text-slate-400">Acumulado diário de chuva e faixa de temperatura (16 dias).</p>

        <div className="mt-4 h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={daily}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="date" tickFormatter={formatDateLabel} stroke="#94a3b8" fontSize={12} />
              <YAxis
                yAxisId="precip"
                orientation="left"
                stroke="#0EA5E9"
                fontSize={12}
                label={{ value: "Chuva (mm)", angle: -90, position: "insideLeft", fill: "#0EA5E9", fontSize: 12 }}
              />
              <YAxis
                yAxisId="temp"
                orientation="right"
                stroke="#10B981"
                fontSize={12}
                label={{ value: "Temp (°C)", angle: 90, position: "insideRight", fill: "#10B981", fontSize: 12 }}
              />
              <Tooltip
                contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "0.75rem" }}
                labelFormatter={formatDateLabel}
              />
              <Legend />
              <Bar
                yAxisId="precip"
                dataKey="precipitation_sum"
                name="Chuva acumulada (mm)"
                fill="#0EA5E9"
                radius={[4, 4, 0, 0]}
              />
              <Line
                yAxisId="temp"
                type="monotone"
                dataKey="temp_max"
                name="Temp. máxima (°C)"
                stroke="#10B981"
                strokeWidth={2}
                dot={false}
              />
              <Line
                yAxisId="temp"
                type="monotone"
                dataKey="temp_min"
                name="Temp. mínima (°C)"
                stroke="#F59E0B"
                strokeWidth={2}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <Droplets size={18} className="text-safra" />
          Balanço hídrico e radiação UV
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Evapotranspiração (ET₀) acumulada por dia e índice UV máximo (16 dias).
        </p>

        <div className="mt-4 h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={daily}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="date" tickFormatter={formatDateLabel} stroke="#94a3b8" fontSize={12} />
              <YAxis
                yAxisId="et0"
                orientation="left"
                stroke="#10B981"
                fontSize={12}
                label={{ value: "ET₀ (mm)", angle: -90, position: "insideLeft", fill: "#10B981", fontSize: 12 }}
              />
              <YAxis
                yAxisId="uv"
                orientation="right"
                stroke="#F59E0B"
                fontSize={12}
                label={{ value: "Índice UV", angle: 90, position: "insideRight", fill: "#F59E0B", fontSize: 12 }}
              />
              <Tooltip
                contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "0.75rem" }}
                labelFormatter={formatDateLabel}
              />
              <Legend />
              <Bar
                yAxisId="et0"
                dataKey="et0_sum"
                name="ET₀ acumulada (mm)"
                fill="#10B981"
                radius={[4, 4, 0, 0]}
              />
              <Line
                yAxisId="uv"
                type="monotone"
                dataKey="uv_index_max"
                name="Índice UV máximo"
                stroke="#F59E0B"
                strokeWidth={2}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
