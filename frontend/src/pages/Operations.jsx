import { useEffect, useMemo, useState } from "react";
import {
  Beaker,
  ClipboardList,
  Droplets,
  Plus,
  Sprout,
  Trash2,
  Wheat,
  Wrench,
} from "lucide-react";

import {
  createPlotOperation,
  deletePlotOperation,
  listPlotOperations,
  listPlots,
} from "../api/farms";

const OPERATION_TYPES = [
  { value: "plantio", label: "Plantio", icon: Sprout },
  { value: "adubacao", label: "Adubação", icon: Beaker },
  { value: "pulverizacao", label: "Pulverização", icon: Droplets },
  { value: "colheita", label: "Colheita", icon: Wheat },
  { value: "irrigacao", label: "Irrigação", icon: Droplets },
  { value: "outro", label: "Outro", icon: Wrench },
];

const emptyForm = {
  plot: "",
  operation_type: "plantio",
  date: new Date().toISOString().slice(0, 10),
  product: "",
  dose: "",
  cost: "",
  notes: "",
};

function operationIcon(type) {
  return OPERATION_TYPES.find((item) => item.value === type)?.icon ?? ClipboardList;
}

function formatCurrency(value) {
  if (value === null || value === undefined || value === "") return null;
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value));
}

function formatDate(isoDate) {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

export default function OperationsPage() {
  const [plots, setPlots] = useState([]);
  const [operations, setOperations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [filterPlot, setFilterPlot] = useState("");
  const [filterType, setFilterType] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const [plotsRes, operationsRes] = await Promise.all([listPlots(), listPlotOperations()]);
      const plotData = plotsRes.data.results ?? plotsRes.data;
      const plotFeatures = plotData.features ?? plotData;
      setPlots(plotFeatures);

      const operationData = operationsRes.data.results ?? operationsRes.data;
      setOperations(operationData);

      if (plotFeatures.length > 0) {
        setForm((prev) => ({
          ...prev,
          plot: prev.plot || String(plotFeatures[0].id ?? plotFeatures[0].properties?.id),
        }));
      }
    } catch {
      setError("Não foi possível carregar as operações.");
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
        operation_type: form.operation_type,
        date: form.date,
        product: form.product,
        dose: form.dose,
        cost: form.cost === "" ? null : Number(form.cost),
        notes: form.notes,
      };
      await createPlotOperation(payload);
      setForm((prev) => ({ ...emptyForm, plot: prev.plot, operation_type: prev.operation_type }));
      setSuccess("Operação registrada com sucesso.");
      await loadData();
    } catch {
      setError("Não foi possível registrar a operação. Verifique os campos do formulário.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Remover este registro?")) return;
    try {
      await deletePlotOperation(id);
      await loadData();
    } catch {
      setError("Não foi possível remover o registro.");
    }
  };

  const filteredOperations = useMemo(() => {
    return operations.filter((operation) => {
      if (filterPlot && String(operation.plot) !== filterPlot) return false;
      if (filterType && operation.operation_type !== filterType) return false;
      return true;
    });
  }, [operations, filterPlot, filterType]);

  const totalCost = useMemo(
    () => filteredOperations.reduce((sum, operation) => sum + (Number(operation.cost) || 0), 0),
    [filteredOperations]
  );

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <div className="rounded-2xl bg-safra/10 p-3 text-safra">
          <ClipboardList size={24} />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Operações de campo</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Registre plantio, adubação, pulverização, colheita e irrigação por talhão, com custos e
            observações.
          </p>
        </div>
      </div>

      <div className="card p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold">Nova operação</h2>

        {plots.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">
            Cadastre uma propriedade e desenhe ao menos um talhão antes de registrar operações.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="label-field" htmlFor="op-plot">
                Talhão
              </label>
              <select id="op-plot" className="input-field" value={form.plot} onChange={handleChange("plot")}>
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
              <label className="label-field" htmlFor="op-type">
                Tipo de operação
              </label>
              <select
                id="op-type"
                className="input-field"
                value={form.operation_type}
                onChange={handleChange("operation_type")}
              >
                {OPERATION_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-field" htmlFor="op-date">
                Data
              </label>
              <input
                id="op-date"
                type="date"
                required
                className="input-field"
                value={form.date}
                onChange={handleChange("date")}
              />
            </div>

            <div>
              <label className="label-field" htmlFor="op-cost">
                Custo (R$)
              </label>
              <input
                id="op-cost"
                type="number"
                min="0"
                step="0.01"
                className="input-field"
                value={form.cost}
                onChange={handleChange("cost")}
                placeholder="0,00"
              />
            </div>

            <div>
              <label className="label-field" htmlFor="op-product">
                Produto / Insumo
              </label>
              <input
                id="op-product"
                type="text"
                className="input-field"
                value={form.product}
                onChange={handleChange("product")}
                placeholder="Ex: Glifosato"
              />
            </div>

            <div>
              <label className="label-field" htmlFor="op-dose">
                Dose / Quantidade
              </label>
              <input
                id="op-dose"
                type="text"
                className="input-field"
                value={form.dose}
                onChange={handleChange("dose")}
                placeholder="Ex: 2 L/ha"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-2">
              <label className="label-field" htmlFor="op-notes">
                Observações
              </label>
              <input
                id="op-notes"
                type="text"
                className="input-field"
                value={form.notes}
                onChange={handleChange("notes")}
                placeholder="Observações adicionais"
              />
            </div>

            <div className="flex items-end sm:col-span-2 lg:col-span-4">
              <button type="submit" disabled={saving} className="btn-primary">
                <Plus size={18} />
                {saving ? "Salvando..." : "Registrar operação"}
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
          <p className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-400">
            {success}
          </p>
        )}
      </div>

      <div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-lg font-semibold">Histórico</h2>

          <div className="flex flex-wrap gap-3">
            <select
              className="input-field"
              value={filterPlot}
              onChange={(event) => setFilterPlot(event.target.value)}
            >
              <option value="">Todos os talhões</option>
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

            <select
              className="input-field"
              value={filterType}
              onChange={(event) => setFilterType(event.target.value)}
            >
              <option value="">Todos os tipos</option>
              {OPERATION_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {totalCost > 0 && (
          <p className="mt-2 text-sm text-slate-400">
            Custo total no filtro atual:{" "}
            <span className="font-display font-bold text-safra">{formatCurrency(totalCost)}</span>
          </p>
        )}

        {loading ? (
          <p className="mt-3 text-sm text-slate-400">Carregando...</p>
        ) : filteredOperations.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">Nenhuma operação registrada ainda.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {filteredOperations.map((operation) => {
              const Icon = operationIcon(operation.operation_type);
              const cost = formatCurrency(operation.cost);
              return (
                <div key={operation.id} className="card flex items-start justify-between gap-3 p-4">
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-slate-900/5 p-2 text-safra dark:bg-slate-800/60">
                      <Icon size={18} />
                    </div>
                    <div>
                      <p className="font-display font-bold">
                        {operation.operation_type_display}
                        <span className="ml-2 font-normal text-slate-400">
                          {formatDate(operation.date)}
                        </span>
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {operation.plot_name} • {operation.property_name}
                      </p>
                      {(operation.product || operation.dose) && (
                        <p className="mt-1 text-sm text-slate-400">
                          {[operation.product, operation.dose].filter(Boolean).join(" — ")}
                        </p>
                      )}
                      {operation.notes && <p className="mt-1 text-sm text-slate-400">{operation.notes}</p>}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {cost && <span className="whitespace-nowrap font-display font-bold text-safra">{cost}</span>}
                    <button
                      onClick={() => handleDelete(operation.id)}
                      className="btn-ghost text-sm hover:border-red-400 hover:text-red-400"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
