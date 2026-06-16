import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  CalendarDays,
  Layers,
  Loader2,
  MapPin,
  Pencil,
  Pin,
  SprayCan,
  Sprout,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import {
  createMarker,
  createPlot,
  deleteMarker,
  deletePlot,
  getProperty,
  listMarkers,
  listPlots,
  patchPlot,
  registerSpray,
  updateMarker,
} from "../api/farms";
import MapView from "../components/MapView";
import { CROP_OPTIONS, cropEmoji } from "../utils/cropTypes";
import { parseKmlOrKmz } from "../utils/kml";
import { MARKER_TYPE_OPTIONS } from "../utils/markerTypes";

const DEFAULT_CENTER = [-15.78, -47.93]; // Brasília, usado como fallback

const emptyPlotForm = { name: "", crop: "", planted_at: "", estimated_harvest_at: "" };
const emptyMarkerForm = { name: "", marker_type: "outro", is_primary: false };

export default function PropertyDetailPage() {
  const { propertyId } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [property, setProperty] = useState(null);
  const [plots, setPlots] = useState([]);
  const [markers, setMarkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const [pendingGeometry, setPendingGeometry] = useState(null);
  const [plotForm, setPlotForm] = useState(emptyPlotForm);
  const [saving, setSaving] = useState(false);

  const [pendingMarkerGeometry, setPendingMarkerGeometry] = useState(null);
  const [markerForm, setMarkerForm] = useState(emptyMarkerForm);
  const [savingMarker, setSavingMarker] = useState(false);

  const [importing, setImporting] = useState(false);

  const [editingPlotId, setEditingPlotId] = useState(null);
  const [editPlotForm, setEditPlotForm] = useState({});
  const [savingEditPlot, setSavingEditPlot] = useState(false);

  const [editingMarkerId, setEditingMarkerId] = useState(null);
  const [editMarkerForm, setEditMarkerForm] = useState({});
  const [savingEditMarker, setSavingEditMarker] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [propertyRes, plotsRes, markersRes] = await Promise.all([
        getProperty(propertyId),
        listPlots(propertyId),
        listMarkers(propertyId),
      ]);
      setProperty(propertyRes.data);
      const plotData = plotsRes.data.results ?? plotsRes.data;
      setPlots(plotData.features ?? plotData);
      const markerData = markersRes.data.results ?? markersRes.data;
      setMarkers(markerData.features ?? markerData);
    } catch {
      setError("Não foi possível carregar os dados da propriedade.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId]);

  const handlePlotFieldChange = (field) => (event) => {
    setPlotForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleMarkerFieldChange = (field) => (event) => {
    setMarkerForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleMarkerPrimaryChange = (event) => {
    setMarkerForm((prev) => ({ ...prev, is_primary: event.target.checked }));
  };

  const handlePolygonCreated = (geojson) => {
    setPendingGeometry(geojson.geometry);
    setPlotForm(emptyPlotForm);
    setError("");
    setInfo("");
  };

  const handleMarkerCreated = (geojson) => {
    setPendingMarkerGeometry(geojson.geometry);
    setMarkerForm(emptyMarkerForm);
    setError("");
    setInfo("");
  };

  const handleSavePlot = async (event) => {
    event.preventDefault();
    if (!pendingGeometry) return;

    setSaving(true);
    setError("");
    try {
      await createPlot({
        property: Number(propertyId),
        name: plotForm.name,
        crop: plotForm.crop || null,
        planted_at: plotForm.planted_at || null,
        estimated_harvest_at: plotForm.estimated_harvest_at || null,
        geometry: pendingGeometry,
      });
      setPendingGeometry(null);
      setPlotForm(emptyPlotForm);
      await loadData();
    } catch {
      setError("Não foi possível salvar o talhão. Verifique o polígono desenhado e os campos.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMarker = async (event) => {
    event.preventDefault();
    if (!pendingMarkerGeometry) return;

    setSavingMarker(true);
    setError("");
    try {
      await createMarker({
        property: Number(propertyId),
        name: markerForm.name,
        marker_type: markerForm.marker_type,
        location: pendingMarkerGeometry,
        is_primary: markerForm.is_primary,
      });
      setPendingMarkerGeometry(null);
      setMarkerForm(emptyMarkerForm);
      await loadData();
    } catch {
      setError("Não foi possível salvar o marcador. Verifique os campos.");
    } finally {
      setSavingMarker(false);
    }
  };

  const handleStartEditPlot = (plot) => {
    const props = plot.properties || plot;
    setEditingPlotId(plot.id ?? props.id);
    setEditPlotForm({
      name: props.name || "",
      crop: props.crop || "",
      planted_at: props.planted_at || "",
      estimated_harvest_at: props.estimated_harvest_at || "",
    });
    setError("");
  };

  const handleSaveEditPlot = async (id) => {
    setSavingEditPlot(true);
    setError("");
    try {
      await patchPlot(id, {
        name: editPlotForm.name,
        crop: editPlotForm.crop || null,
        planted_at: editPlotForm.planted_at || null,
        estimated_harvest_at: editPlotForm.estimated_harvest_at || null,
      });
      setEditingPlotId(null);
      await loadData();
    } catch {
      setError("Não foi possível salvar as alterações do talhão.");
    } finally {
      setSavingEditPlot(false);
    }
  };

  const handleStartEditMarker = (marker) => {
    const props = marker.properties || marker;
    setEditingMarkerId(marker.id ?? props.id);
    setEditMarkerForm({
      name: props.name || "",
      marker_type: props.marker_type || "outro",
    });
    setError("");
  };

  const handleSaveEditMarker = async (id) => {
    setSavingEditMarker(true);
    setError("");
    try {
      await updateMarker(id, {
        name: editMarkerForm.name,
        marker_type: editMarkerForm.marker_type,
      });
      setEditingMarkerId(null);
      await loadData();
    } catch {
      setError("Não foi possível salvar as alterações do marcador.");
    } finally {
      setSavingEditMarker(false);
    }
  };

  const handleDeletePlot = async (id) => {
    if (!window.confirm("Remover este talhão?")) return;
    try {
      await deletePlot(id);
      await loadData();
    } catch {
      setError("Não foi possível remover o talhão.");
    }
  };

  const handleDeleteMarker = async (id) => {
    if (!window.confirm("Remover este marcador?")) return;
    try {
      await deleteMarker(id);
      await loadData();
    } catch {
      setError("Não foi possível remover o marcador.");
    }
  };

  const handleSetPrimaryMarker = async (id) => {
    try {
      await updateMarker(id, { is_primary: true });
      await loadData();
    } catch {
      setError("Não foi possível definir o marcador principal.");
    }
  };

  const handleRegisterSpray = async (id) => {
    try {
      await registerSpray(id);
      await loadData();
    } catch {
      setError("Não foi possível registrar a pulverização.");
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleImportFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setError("");
    setInfo("");

    let plotsImported = 0;
    let markersImported = 0;
    let skipped = 0;

    try {
      const collection = await parseKmlOrKmz(file);
      let hasPrimaryMarker = markers.some((marker) => (marker.properties || marker).is_primary);

      for (const feature of collection.features) {
        const geomType = feature.geometry?.type;
        const featureName = feature.properties?.name;

        if (geomType === "Polygon") {
          plotsImported += 1;
          await createPlot({
            property: Number(propertyId),
            name: featureName || `Talhão importado ${plotsImported}`,
            crop: null,
            geometry: feature.geometry,
          });
        } else if (geomType === "Point") {
          markersImported += 1;
          const isPrimary = !hasPrimaryMarker;
          await createMarker({
            property: Number(propertyId),
            name: featureName || `Marcador importado ${markersImported}`,
            marker_type: "outro",
            location: feature.geometry,
            is_primary: isPrimary,
          });
          if (isPrimary) hasPrimaryMarker = true;
        } else {
          skipped += 1;
        }
      }

      const parts = [];
      if (plotsImported > 0) parts.push(`${plotsImported} talhão(ões)`);
      if (markersImported > 0) parts.push(`${markersImported} marcador(es)`);
      if (parts.length === 0) {
        setError("Nenhum polígono ou ponto compatível foi encontrado no arquivo.");
      } else {
        let message = `Importação concluída: ${parts.join(" e ")} adicionados.`;
        if (skipped > 0) {
          message += ` ${skipped} geometria(s) ignorada(s) (tipo não suportado).`;
        }
        setInfo(message);
      }

      await loadData();
    } catch (err) {
      setError(err.message || "Não foi possível importar o arquivo KML/KMZ.");
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const mapCenter = (() => {
    const primaryMarker = markers.find((marker) => (marker.properties || marker).is_primary);
    if (primaryMarker?.geometry?.coordinates) {
      const [lon, lat] = primaryMarker.geometry.coordinates;
      return [lat, lon];
    }
    if (property?.location?.coordinates) {
      const [lon, lat] = property.location.coordinates;
      return [lat, lon];
    }
    if (plots.length > 0) {
      const coords = plots[0].geometry?.coordinates?.[0] ?? [];
      if (coords.length > 0) {
        const avgLat = coords.reduce((sum, c) => sum + c[1], 0) / coords.length;
        const avgLon = coords.reduce((sum, c) => sum + c[0], 0) / coords.length;
        return [avgLat, avgLon];
      }
    }
    return DEFAULT_CENTER;
  })();

  if (loading) {
    return <p className="p-6 text-sm text-slate-400">Carregando propriedade...</p>;
  }

  return (
    <div className="relative h-full">
      <MapView
        center={mapCenter}
        plots={plots}
        markers={markers}
        onPolygonCreated={handlePolygonCreated}
        onMarkerCreated={handleMarkerCreated}
        height="100%"
        rounded={false}
      />

        <div className="pointer-events-none absolute left-3 top-3 z-[1000] max-w-xs sm:max-w-sm">
          <div className="pointer-events-auto rounded-2xl bg-white/90 p-3 shadow-lg backdrop-blur dark:bg-slate-900/80 sm:p-4">
            <Link to="/propriedades" className="text-xs text-atmosfera hover:text-sky-400">
              ← Voltar para propriedades
            </Link>
            <h1 className="mt-1 font-display text-xl font-bold sm:text-2xl">{property?.name}</h1>
            <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
              <MapPin size={12} />
              {property?.municipality}
              {property?.state ? ` - ${property.state}` : ""}
            </p>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Use as ferramentas de desenho (canto superior direito do mapa) para criar um talhão
              (polígono) ou um marcador (ponto), ou importe um arquivo do Google Earth (.kml/.kmz).
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".kml,.kmz"
              className="hidden"
              onChange={handleImportFile}
            />
            <button
              type="button"
              onClick={handleImportClick}
              disabled={importing}
              className="btn-secondary mt-3 w-full text-sm"
            >
              {importing ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
              {importing ? "Importando..." : "Importar KML/KMZ"}
            </button>
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[1000] flex flex-col items-center gap-3 p-3 sm:p-4">
          {pendingGeometry && (
            <form
              onSubmit={handleSavePlot}
              className="pointer-events-auto grid w-full max-w-3xl gap-4 rounded-2xl border border-safra/40 bg-white/95 p-4 shadow-xl backdrop-blur dark:bg-slate-900/90 sm:grid-cols-3"
            >
              <div className="sm:col-span-3 flex items-center gap-2 text-sm font-semibold text-safra">
                <Layers size={16} />
                Novo talhão (polígono desenhado)
              </div>
              <div className="sm:col-span-1">
                <label className="label-field" htmlFor="plot-name">
                  Nome do talhão
                </label>
                <input
                  id="plot-name"
                  required
                  className="input-field"
                  value={plotForm.name}
                  onChange={handlePlotFieldChange("name")}
                  placeholder="Talhão 03"
                />
              </div>
              <div className="sm:col-span-1">
                <label className="label-field" htmlFor="plot-crop">
                  Cultura (opcional)
                </label>
                <select
                  id="plot-crop"
                  className="input-field"
                  value={plotForm.crop}
                  onChange={handlePlotFieldChange("crop")}
                >
                  <option value="">Selecione a cultura</option>
                  {CROP_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.emoji} {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end gap-3 sm:col-span-1">
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? "Salvando..." : "Salvar talhão"}
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => {
                    setPendingGeometry(null);
                    setPlotForm(emptyPlotForm);
                  }}
                >
                  Descartar
                </button>
              </div>
              <div className="sm:col-span-1">
                <label className="label-field" htmlFor="plot-planted-at">
                  Data de plantio (opcional)
                </label>
                <input
                  id="plot-planted-at"
                  type="date"
                  className="input-field"
                  value={plotForm.planted_at}
                  onChange={handlePlotFieldChange("planted_at")}
                />
              </div>
              <div className="sm:col-span-1">
                <label className="label-field" htmlFor="plot-harvest-at">
                  Estimativa de colheita (opcional)
                </label>
                <input
                  id="plot-harvest-at"
                  type="date"
                  className="input-field"
                  value={plotForm.estimated_harvest_at}
                  onChange={handlePlotFieldChange("estimated_harvest_at")}
                />
              </div>
            </form>
          )}

          {pendingMarkerGeometry && (
            <form
              onSubmit={handleSaveMarker}
              className="pointer-events-auto grid w-full max-w-3xl gap-4 rounded-2xl border border-alerta/40 bg-white/95 p-4 shadow-xl backdrop-blur dark:bg-slate-900/90 sm:grid-cols-3"
            >
              <div className="sm:col-span-3 flex items-center gap-2 text-sm font-semibold text-alerta">
                <Pin size={16} />
                Novo marcador (ponto desenhado)
              </div>
              <div className="sm:col-span-1">
                <label className="label-field" htmlFor="marker-name">
                  Nome do marcador
                </label>
                <input
                  id="marker-name"
                  required
                  className="input-field"
                  value={markerForm.name}
                  onChange={handleMarkerFieldChange("name")}
                  placeholder="Sede, poço, estação..."
                />
              </div>
              <div className="sm:col-span-1">
                <label className="label-field" htmlFor="marker-type">
                  Tipo
                </label>
                <select
                  id="marker-type"
                  className="input-field"
                  value={markerForm.marker_type}
                  onChange={handleMarkerFieldChange("marker_type")}
                >
                  {MARKER_TYPE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <label className="mt-2 flex items-center gap-2 text-sm text-slate-400">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-safra focus:ring-safra"
                    checked={markerForm.is_primary}
                    onChange={handleMarkerPrimaryChange}
                  />
                  <span className="flex items-center gap-1">
                    <Star size={14} />
                    Definir como marcador principal
                  </span>
                </label>
              </div>
              <div className="flex items-end gap-3 sm:col-span-1">
                <button type="submit" disabled={savingMarker} className="btn-primary">
                  {savingMarker ? "Salvando..." : "Salvar marcador"}
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => {
                    setPendingMarkerGeometry(null);
                    setMarkerForm(emptyMarkerForm);
                  }}
                >
                  Descartar
                </button>
              </div>
            </form>
          )}

          {info && (
            <p className="pointer-events-auto w-full max-w-3xl rounded-xl border border-safra/40 bg-safra/10 px-3 py-2 text-sm text-safra backdrop-blur">
              {info}
            </p>
          )}

          {error && (
            <p className="pointer-events-auto flex w-full max-w-3xl items-start justify-between gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400 backdrop-blur">
              <span>{error}</span>
              <button type="button" onClick={() => setError("")} className="shrink-0">
                <X size={16} />
              </button>
            </p>
          )}
        </div>

      <div className="pointer-events-none absolute right-3 top-36 bottom-3 z-[1000] w-80 max-w-[calc(100%-1.5rem)]">
        <div className="pointer-events-auto flex h-full flex-col gap-4 overflow-y-auto rounded-2xl bg-white/90 p-3 shadow-lg backdrop-blur dark:bg-slate-900/80 sm:p-4">
      <div>
        <h2 className="font-display text-sm font-semibold">Talhões cadastrados</h2>

        {plots.length === 0 ? (
          <p className="mt-2 text-xs text-slate-400">
            Nenhum talhão desenhado ainda. Desenhe um polígono no mapa ou importe um arquivo
            KML/KMZ para começar.
          </p>
        ) : (
          <div className="mt-2 space-y-3">
            {plots.map((plot) => {
              const props = plot.properties || plot;
              const id = plot.id ?? props.id;

              if (editingPlotId === id) {
                return (
                  <div key={id} className="card p-3 space-y-2 border border-atmosfera/40">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-atmosfera">
                      <Pencil size={12} />
                      Editar talhão
                    </p>
                    <input
                      className="input-field text-xs"
                      placeholder="Nome do talhão"
                      value={editPlotForm.name}
                      onChange={(e) => setEditPlotForm((prev) => ({ ...prev, name: e.target.value }))}
                    />
                    <select
                      className="input-field text-xs"
                      value={editPlotForm.crop}
                      onChange={(e) => setEditPlotForm((prev) => ({ ...prev, crop: e.target.value }))}
                    >
                      <option value="">Sem cultura</option>
                      {CROP_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.emoji} {option.label}
                        </option>
                      ))}
                    </select>
                    <div>
                      <label className="text-xs text-slate-500 dark:text-slate-400">Data de plantio</label>
                      <input
                        type="date"
                        className="input-field text-xs"
                        value={editPlotForm.planted_at}
                        onChange={(e) => setEditPlotForm((prev) => ({ ...prev, planted_at: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-500 dark:text-slate-400">Estimativa de colheita</label>
                      <input
                        type="date"
                        className="input-field text-xs"
                        value={editPlotForm.estimated_harvest_at}
                        onChange={(e) => setEditPlotForm((prev) => ({ ...prev, estimated_harvest_at: e.target.value }))}
                      />
                    </div>
                    <div className="flex gap-1.5 pt-1">
                      <button
                        onClick={() => handleSaveEditPlot(id)}
                        disabled={savingEditPlot || !editPlotForm.name}
                        className="btn-primary flex-1 px-2 py-1.5 text-xs"
                      >
                        {savingEditPlot ? "Salvando..." : "Salvar"}
                      </button>
                      <button
                        onClick={() => setEditingPlotId(null)}
                        className="btn-ghost px-2 py-1.5 text-xs"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div key={id} className="card p-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="flex items-center gap-2 font-display text-sm font-bold">
                      <span>{cropEmoji(props.crop)}</span>
                      {props.name}
                    </h3>
                    <button
                      onClick={() => handleStartEditPlot(plot)}
                      className="btn-ghost shrink-0 p-1 text-xs"
                      title="Editar talhão"
                    >
                      <Pencil size={13} />
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {props.crop_display || "Cultura não definida"}
                  </p>
                  <p className="mt-1 font-body text-lg font-semibold text-safra">
                    {props.area_ha} ha
                  </p>
                  <div className="mt-2 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                    {props.planted_at && (
                      <p className="flex items-center gap-1.5">
                        <Sprout size={12} />
                        Plantio: {new Date(props.planted_at).toLocaleDateString("pt-BR")}
                      </p>
                    )}
                    {props.estimated_harvest_at && (
                      <p className="flex items-center gap-1.5">
                        <CalendarDays size={12} />
                        Colheita prevista: {new Date(props.estimated_harvest_at).toLocaleDateString("pt-BR")}
                      </p>
                    )}
                    {props.last_spray_at && (
                      <p className="flex items-center gap-1.5">
                        <SprayCan size={12} />
                        Última pulverização: {new Date(props.last_spray_at).toLocaleString("pt-BR")}
                      </p>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button
                      onClick={() => navigate(`/talhoes/${id}`)}
                      className="btn-secondary flex-1 px-2 py-1.5 text-xs"
                    >
                      Ver previsão
                    </button>
                    <button
                      onClick={() => handleRegisterSpray(id)}
                      className="btn-ghost px-2 py-1.5 text-xs"
                      title="Registrar pulverização agora"
                    >
                      <SprayCan size={14} />
                    </button>
                    <button
                      onClick={() => handleDeletePlot(id)}
                      className="btn-ghost px-2 py-1.5 text-xs hover:border-red-400 hover:text-red-400"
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

      <div>
        <h2 className="font-display text-sm font-semibold">Marcadores</h2>

        {markers.length === 0 ? (
          <p className="mt-2 text-xs text-slate-400">
            Nenhum marcador cadastrado. Use a ferramenta de ponto no mapa para marcar sede,
            estações, silos, poços etc.
          </p>
        ) : (
          <div className="mt-2 space-y-2">
            {markers.map((marker) => {
              const props = marker.properties || marker;
              const id = marker.id ?? props.id;

              if (editingMarkerId === id) {
                return (
                  <div key={id} className="card p-3 space-y-2 border border-atmosfera/40">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-atmosfera">
                      <Pencil size={12} />
                      Editar marcador
                    </p>
                    <input
                      className="input-field text-xs"
                      placeholder="Nome do marcador"
                      value={editMarkerForm.name}
                      onChange={(e) => setEditMarkerForm((prev) => ({ ...prev, name: e.target.value }))}
                    />
                    <select
                      className="input-field text-xs"
                      value={editMarkerForm.marker_type}
                      onChange={(e) => setEditMarkerForm((prev) => ({ ...prev, marker_type: e.target.value }))}
                    >
                      {MARKER_TYPE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <div className="flex gap-1.5 pt-1">
                      <button
                        onClick={() => handleSaveEditMarker(id)}
                        disabled={savingEditMarker || !editMarkerForm.name}
                        className="btn-primary flex-1 px-2 py-1.5 text-xs"
                      >
                        {savingEditMarker ? "Salvando..." : "Salvar"}
                      </button>
                      <button
                        onClick={() => setEditingMarkerId(null)}
                        className="btn-ghost px-2 py-1.5 text-xs"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div key={id} className="card flex items-center justify-between gap-3 p-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-alerta/10 text-alerta">
                      <Pin size={14} />
                    </span>
                    <div>
                      <p className="flex items-center gap-1.5 font-display font-semibold leading-tight">
                        {props.name}
                        {props.is_primary && (
                          <span className="flex items-center gap-1 rounded-full bg-alerta/10 px-2 py-0.5 text-xs font-semibold text-alerta">
                            <Star size={11} />
                            Principal
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {props.marker_type_display}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleStartEditMarker(marker)}
                      className="btn-ghost p-1.5 text-sm"
                      title="Editar marcador"
                    >
                      <Pencil size={14} />
                    </button>
                    {!props.is_primary && (
                      <button
                        onClick={() => handleSetPrimaryMarker(id)}
                        className="btn-ghost p-1.5 text-sm"
                        title="Definir como marcador principal"
                      >
                        <Star size={14} />
                      </button>
                    )}
                    <button
                      onClick={() => handleDeleteMarker(id)}
                      className="btn-ghost p-1.5 text-sm hover:border-red-400 hover:text-red-400"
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
      </div>
    </div>
  );
}
