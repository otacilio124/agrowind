import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, Layers, MapPin, Pencil, Pin, Plus, Trash2, X } from "lucide-react";

import {
  createProperty,
  deleteProperty,
  getPropertyForecast,
  listProperties,
  updateProperty,
} from "../api/farms";
import { listCitiesByState, listStates } from "../api/ibge";
import HourlyForecastPanel from "../components/HourlyForecastPanel";
import PropertiesMap from "../components/PropertiesMap";
import { rainForecastLine } from "../utils/weather";

const emptyForm = { name: "", state: "", municipality: "" };

export default function PropertiesPage() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [loadingCities, setLoadingCities] = useState(false);

  const [selectedId, setSelectedId] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [forecastLoading, setForecastLoading] = useState(false);

  const loadProperties = async () => {
    setLoading(true);
    try {
      const { data } = await listProperties();
      setProperties(data.results ?? data);
    } catch {
      setError("Não foi possível carregar as propriedades.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProperties();
  }, []);

  useEffect(() => {
    listStates()
      .then(({ data }) => setStates(data))
      .catch(() => setStates([]));
  }, []);

  useEffect(() => {
    if (!form.state) {
      setCities([]);
      return;
    }
    let active = true;
    setLoadingCities(true);
    listCitiesByState(form.state)
      .then(({ data }) => {
        if (active) setCities(data);
      })
      .catch(() => {
        if (active) setCities([]);
      })
      .finally(() => {
        if (active) setLoadingCities(false);
      });
    return () => {
      active = false;
    };
  }, [form.state]);

  useEffect(() => {
    if (!selectedId) {
      setForecast(null);
      return;
    }
    let active = true;
    setForecastLoading(true);
    getPropertyForecast(selectedId)
      .then(({ data }) => {
        if (active) setForecast(data);
      })
      .catch(() => {
        if (active) setForecast(null);
      })
      .finally(() => {
        if (active) setForecastLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleStateChange = (event) => {
    const state = event.target.value;
    setForm((prev) => ({ ...prev, state, municipality: "" }));
  };

  const startCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const startEdit = (property) => {
    setEditingId(property.id);
    setForm({
      name: property.name,
      state: property.state || "",
      municipality: property.municipality,
    });
    setShowForm(true);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (editingId) {
        await updateProperty(editingId, form);
      } else {
        await createProperty(form);
      }
      setForm(emptyForm);
      setEditingId(null);
      setShowForm(false);
      await loadProperties();
    } catch {
      setError("Não foi possível salvar a propriedade. Verifique os campos.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Remover esta propriedade e todos os talhões associados?")) return;
    try {
      await deleteProperty(id);
      if (selectedId === id) setSelectedId(null);
      await loadProperties();
    } catch {
      setError("Não foi possível remover a propriedade.");
    }
  };

  const selectedProperty = properties.find((property) => property.id === selectedId);

  return (
    <div className="relative h-full">
      <PropertiesMap properties={properties} selectedId={selectedId} onSelect={setSelectedId} height="100%" />

      <div className="pointer-events-none absolute left-3 top-3 bottom-3 z-[1000] flex w-full max-w-xs flex-col gap-3 sm:max-w-sm">
        <div className="pointer-events-auto shrink-0 rounded-2xl bg-white/90 p-3 shadow-lg backdrop-blur dark:bg-slate-900/80 sm:p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-xl font-bold sm:text-2xl">Propriedades</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {properties.length} propriedade{properties.length === 1 ? "" : "s"} cadastrada
                {properties.length === 1 ? "" : "s"}
              </p>
            </div>
            {!showForm && (
              <button type="button" onClick={startCreate} className="btn-primary text-sm">
                <Plus size={16} />
                Nova
              </button>
            )}
          </div>

          {!showForm && (
            <div className="mt-3 border-t border-slate-200 pt-3 dark:border-slate-800">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Chuva prevista
              </p>
              <div
                className="mt-1.5 h-2 w-full rounded-full"
                style={{ background: "linear-gradient(to right, #3B82F6, #22D3EE, #10B981)" }}
              />
              <div className="mt-1 flex justify-between text-[10px] text-slate-500 dark:text-slate-400">
                <span>Iminente</span>
                <span>Sem previsão (16 dias)</span>
              </div>
            </div>
          )}

          {showForm && (
            <form onSubmit={handleSubmit} className="mt-3 space-y-3 border-t border-slate-200 pt-3 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold">
                  {editingId ? "Editar propriedade" : "Nova propriedade"}
                </h2>
                <button type="button" onClick={cancelEdit} className="text-slate-400 hover:text-slate-200">
                  <X size={16} />
                </button>
              </div>
              <div>
                <label className="label-field" htmlFor="name">
                  Nome da propriedade
                </label>
                <input
                  id="name"
                  required
                  className="input-field"
                  value={form.name}
                  onChange={handleChange("name")}
                  placeholder="Fazenda Santa Luzia"
                />
              </div>
              <div>
                <label className="label-field" htmlFor="state">
                  Estado (UF)
                </label>
                <select id="state" required className="input-field" value={form.state} onChange={handleStateChange}>
                  <option value="">Selecione...</option>
                  {states.map((uf) => (
                    <option key={uf.id} value={uf.sigla}>
                      {uf.nome} ({uf.sigla})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-field" htmlFor="municipality">
                  Município
                </label>
                <select
                  id="municipality"
                  required
                  className="input-field"
                  value={form.municipality}
                  onChange={handleChange("municipality")}
                  disabled={!form.state || loadingCities}
                >
                  <option value="">
                    {!form.state
                      ? "Selecione o estado primeiro"
                      : loadingCities
                        ? "Carregando municípios..."
                        : "Selecione..."}
                  </option>
                  {cities.map((city) => (
                    <option key={city.id} value={city.nome}>
                      {city.nome}
                    </option>
                  ))}
                </select>
              </div>

              {error && (
                <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                  {error}
                </p>
              )}

              <div className="flex gap-2">
                <button type="submit" disabled={saving} className="btn-primary flex-1 text-sm">
                  {saving ? "Salvando..." : editingId ? "Salvar alterações" : "Criar propriedade"}
                </button>
                <button type="button" onClick={cancelEdit} className="btn-ghost text-sm">
                  Cancelar
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="pointer-events-auto min-h-0 flex-1 overflow-y-auto rounded-2xl bg-white/90 p-2 shadow-lg backdrop-blur dark:bg-slate-900/80 sm:p-3">
          {loading ? (
            <p className="p-3 text-sm text-slate-400">Carregando propriedades...</p>
          ) : properties.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-6 text-center">
              <Building2 size={28} className="text-slate-500" />
              <p className="text-xs text-slate-400">
                Nenhuma propriedade cadastrada ainda. Crie a primeira para começar a desenhar talhões e
                acompanhar o clima.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {error && !showForm && (
                <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                  {error}
                </p>
              )}
              {properties.map((property) => (
                <div
                  key={property.id}
                  onClick={() => setSelectedId(property.id)}
                  className={`cursor-pointer rounded-xl border p-2.5 transition ${
                    selectedId === property.id
                      ? "border-safra bg-safra/10"
                      : "border-transparent hover:border-slate-300 hover:bg-slate-900/5 dark:hover:border-slate-700 dark:hover:bg-slate-800/40"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-sm font-bold leading-tight">{property.name}</h3>
                      <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        <MapPin size={12} className="shrink-0" />
                        <span className="truncate">
                          {property.municipality}
                          {property.state ? ` - ${property.state}` : ""}
                        </span>
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          startEdit(property);
                        }}
                        className="rounded-lg border border-slate-300 p-1.5 text-slate-500 transition hover:border-slate-400 hover:text-slate-700 dark:border-slate-700 dark:text-slate-400 dark:hover:border-slate-500 dark:hover:text-slate-200"
                        title="Editar"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleDelete(property.id);
                        }}
                        className="rounded-lg border border-slate-300 p-1.5 text-slate-500 transition hover:border-red-400 hover:text-red-400 dark:border-slate-700 dark:text-slate-400"
                        title="Remover"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Layers size={12} className="text-atmosfera" />
                      {property.plot_count ?? 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <Pin size={12} className="text-alerta" />
                      {property.marker_count ?? 0}
                    </span>
                    <span className="truncate">{rainForecastLine(property.hours_until_rain)}</span>
                  </div>
                  <Link
                    to={`/propriedades/${property.id}`}
                    onClick={(event) => event.stopPropagation()}
                    className="mt-2 inline-flex text-xs text-atmosfera hover:text-sky-400"
                  >
                    Ver mapa e talhões →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedProperty && (
        <div className="pointer-events-none absolute bottom-3 right-3 left-3 z-[1000] sm:left-auto sm:max-w-xl">
          <div className="pointer-events-auto rounded-2xl bg-white/90 p-3 shadow-lg backdrop-blur dark:bg-slate-900/80 sm:p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate font-display text-base font-bold sm:text-lg">{selectedProperty.name}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {rainForecastLine(selectedProperty.hours_until_rain)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="shrink-0 text-slate-400 hover:text-slate-200"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-3">
              {forecastLoading ? (
                <p className="text-sm text-slate-400">Carregando previsão...</p>
              ) : (
                <HourlyForecastPanel hourly={forecast?.hourly ?? []} />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
