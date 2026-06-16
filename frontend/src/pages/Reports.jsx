import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3, CalendarRange, Droplets, RefreshCw, Trophy } from "lucide-react";

import { getRainfallReport } from "../api/reports";

function toISODate(date) {
  return date.toISOString().slice(0, 10);
}

function defaultRange() {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 7);
  return { start: toISODate(start), end: toISODate(end) };
}

export default function ReportsPage() {
  const [range, setRange] = useState(defaultRange());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReport = async (start, end) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await getRainfallReport(start, end);
      setReport(data);
    } catch {
      setError("Não foi possível carregar o relatório de chuva.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport(range.start, range.end);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (field) => (event) => {
    setRange((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    loadReport(range.start, range.end);
  };

  const ranking = report?.ranking ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="rounded-2xl bg-atmosfera/10 p-3 text-atmosfera">
          <BarChart3 size={24} />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Relatórios</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Chuva acumulada por talhão no período selecionado, com ranking dos talhões mais chuvosos.
          </p>
        </div>
      </div>

      <div className="card p-5">
        <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-4">
          <div>
            <label className="label-field" htmlFor="start">
              Data inicial
            </label>
            <div className="relative">
              <CalendarRange size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                id="start"
                type="date"
                className="input-field pl-10"
                value={range.start}
                onChange={handleChange("start")}
              />
            </div>
          </div>
          <div>
            <label className="label-field" htmlFor="end">
              Data final
            </label>
            <div className="relative">
              <CalendarRange size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                id="end"
                type="date"
                className="input-field pl-10"
                value={range.end}
                onChange={handleChange("end")}
              />
            </div>
          </div>
          <button type="submit" className="btn-primary">
            <RefreshCw size={18} />
            Atualizar relatório
          </button>
        </form>
      </div>

      {error && (
        <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>
      )}

      <div className="card p-5">
        <h2 className="font-display text-lg font-semibold">Ranking de chuva acumulada</h2>
        <p className="mt-1 text-sm text-slate-400">
          Período de {report?.start} a {report?.end}.
        </p>

        {loading ? (
          <p className="mt-4 text-sm text-slate-400">Carregando relatório...</p>
        ) : ranking.length === 0 ? (
          <p className="mt-4 text-sm text-slate-400">Nenhum talhão cadastrado para gerar o relatório.</p>
        ) : (
          <>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ranking}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="plot_name" stroke="#94a3b8" fontSize={12} />
                  <YAxis
                    stroke="#0EA5E9"
                    fontSize={12}
                    label={{ value: "mm", position: "insideLeft", fill: "#0EA5E9", fontSize: 12 }}
                  />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "0.75rem" }}
                  />
                  <Bar dataKey="rainfall_mm" name="Chuva acumulada (mm)" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-700 text-slate-400">
                    <th className="py-2 pr-4 font-display">
                      <Trophy size={14} />
                    </th>
                    <th className="py-2 pr-4 font-display">Talhão</th>
                    <th className="py-2 pr-4 font-display">Propriedade</th>
                    <th className="py-2 pr-4 font-display">Cultura</th>
                    <th className="py-2 pr-4 font-display">Área (ha)</th>
                    <th className="py-2 pr-4 font-display">
                      <span className="inline-flex items-center gap-1.5">
                        <Droplets size={14} />
                        Chuva acumulada (mm)
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ranking.map((item, index) => (
                    <tr key={item.plot_id} className="border-b border-slate-800">
                      <td className="py-2 pr-4 text-slate-400">{index + 1}</td>
                      <td className="py-2 pr-4 font-semibold">{item.plot_name}</td>
                      <td className="py-2 pr-4 text-slate-400">{item.property_name}</td>
                      <td className="py-2 pr-4 text-slate-400">{item.crop || "—"}</td>
                      <td className="py-2 pr-4 text-slate-400">{item.area_ha}</td>
                      <td className="py-2 pr-4 font-display font-bold text-atmosfera">{item.rainfall_mm} mm</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
