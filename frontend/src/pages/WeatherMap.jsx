import { useEffect, useState } from "react";
import { Cloud, CloudRain, Gauge, Thermometer, Wind } from "lucide-react";

import { listMarkers, listPlots, listProperties } from "../api/farms";

const OVERLAYS = [
  { value: "wind", label: "Vento", icon: Wind },
  { value: "rain", label: "Chuva", icon: CloudRain },
  { value: "temp", label: "Temperatura", icon: Thermometer },
  { value: "clouds", label: "Nuvens", icon: Cloud },
  { value: "pressure", label: "Pressão", icon: Gauge },
];

const DEFAULT_CENTER = { lat: -15.78, lon: -47.93 };

function buildEmbedUrl(center, overlay) {
  const params = new URLSearchParams({
    lat: center.lat.toFixed(4),
    lon: center.lon.toFixed(4),
    detailLat: center.lat.toFixed(4),
    detailLon: center.lon.toFixed(4),
    width: "650",
    height: "450",
    zoom: "10",
    level: "surface",
    overlay,
    product: "ecmwf",
    menu: "",
    message: "true",
    marker: "true",
    calendar: "now",
    pressure: "",
    type: "map",
    location: "coordinates",
    detail: "",
    metricWind: "km/h",
    metricTemp: "°C",
    radarRange: "-1",
  });
  return `https://embed.windy.com/embed2.html?${params.toString()}`;
}

export default function WeatherMapPage() {
  const [properties, setProperties] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [overlay, setOverlay] = useState("wind");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listProperties()
      .then(({ data }) => {
        const list = data.results ?? data;
        setProperties(list);
        if (list.length > 0) setSelectedId(String(list[0].id));
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedId) return;

    const property = properties.find((item) => String(item.id) === selectedId);
    if (!property) return;

    let active = true;

    const fallbackToPlots = () => {
      listPlots(property.id)
        .then(({ data }) => {
          if (!active) return;
          const plotData = data.results ?? data;
          const features = plotData.features ?? plotData;
          if (features.length > 0) {
            const coords = features[0].geometry?.coordinates?.[0] ?? [];
            if (coords.length > 0) {
              const avgLat = coords.reduce((sum, c) => sum + c[1], 0) / coords.length;
              const avgLon = coords.reduce((sum, c) => sum + c[0], 0) / coords.length;
              setCenter({ lat: avgLat, lon: avgLon });
              return;
            }
          }
          setCenter(DEFAULT_CENTER);
        })
        .catch(() => {
          if (active) setCenter(DEFAULT_CENTER);
        });
    };

    listMarkers(property.id)
      .then(({ data }) => {
        if (!active) return;
        const markerData = data.results ?? data;
        const features = markerData.features ?? markerData;
        const primary = features.find((marker) => (marker.properties || marker).is_primary);
        if (primary?.geometry?.coordinates) {
          const [lon, lat] = primary.geometry.coordinates;
          setCenter({ lat, lon });
          return;
        }

        if (property.location?.coordinates) {
          const [lon, lat] = property.location.coordinates;
          setCenter({ lat, lon });
          return;
        }

        fallbackToPlots();
      })
      .catch(() => {
        if (!active) return;
        if (property.location?.coordinates) {
          const [lon, lat] = property.location.coordinates;
          setCenter({ lat, lon });
          return;
        }
        fallbackToPlots();
      });

    return () => {
      active = false;
    };
  }, [selectedId, properties]);

  return (
    <div className="relative h-full">
      {properties.length === 0 && !loading ? (
        <div className="flex h-full items-center justify-center text-sm text-slate-400">
          Nenhuma propriedade cadastrada ainda.
        </div>
      ) : (
        <iframe
          key={`${center.lat}-${center.lon}-${overlay}`}
          title="Mapa de clima Windy"
          src={buildEmbedUrl(center, overlay)}
          className="h-full w-full border-0"
          loading="lazy"
        />
      )}

      <div className="pointer-events-none absolute left-3 top-3 z-[1000] max-w-xs sm:max-w-sm">
        <div className="pointer-events-auto rounded-2xl bg-white/90 p-3 shadow-lg backdrop-blur dark:bg-slate-900/80 sm:p-4">
          <h1 className="font-display text-xl font-bold sm:text-2xl">Mapa de Clima</h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Visualização animada de vento, chuva, temperatura, nuvens e pressão — dados via
            Windy.com.
          </p>

          <div className="mt-3">
            <label className="label-field" htmlFor="property-select">
              Propriedade
            </label>
            {loading ? (
              <p className="text-sm text-slate-400">Carregando propriedades...</p>
            ) : (
              <select
                id="property-select"
                className="input-field"
                value={selectedId}
                onChange={(event) => setSelectedId(event.target.value)}
              >
                {properties.map((property) => (
                  <option key={property.id} value={property.id}>
                    {property.name} — {property.municipality}
                    {property.state ? ` (${property.state})` : ""}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="mt-3">
            <span className="label-field">Camada</span>
            <div className="flex flex-wrap gap-2">
              {OVERLAYS.map((item) => {
                const Icon = item.icon;
                const active = overlay === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setOverlay(item.value)}
                    className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                      active
                        ? "border-atmosfera bg-atmosfera/15 text-atmosfera"
                        : "border-slate-700 text-slate-300 hover:border-slate-500"
                    }`}
                  >
                    <Icon size={15} />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <p className="pointer-events-none absolute bottom-3 left-3 right-3 z-[1000] max-w-xl rounded-xl bg-white/80 px-3 py-2 text-xs text-slate-500 backdrop-blur dark:bg-slate-900/70 dark:text-slate-400 sm:left-auto">
        O mapa é um widget público da Windy.com (windy.com), centralizado nas coordenadas da
        propriedade selecionada. Para a previsão detalhada por talhão (Delta-T, janela de
        pulverização), use o dashboard do talhão.
      </p>
    </div>
  );
}
