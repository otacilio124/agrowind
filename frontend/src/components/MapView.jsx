import maplibregl from "maplibre-gl";
import { Check, MapPin, Square, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cropEmoji } from "../utils/cropTypes";
import { rainForecastLine, windDirectionLabel } from "../utils/weather";

const ESRI_IMAGERY_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

const MARKER_TYPE_META = {
  sede: { label: "S", color: "#10B981" },
  estacao: { label: "E", color: "#0EA5E9" },
  silo: { label: "A", color: "#F59E0B" },
  poco: { label: "P", color: "#38BDF8" },
  outro: { label: "?", color: "#94A3B8" },
};

const RAIN_FILL_COLOR = [
  "interpolate",
  ["linear"],
  ["coalesce", ["get", "hours_until_rain"], 48],
  0, "#EF4444",
  12, "#F59E0B",
  24, "#FACC15",
  48, "#10B981",
];

const EMPTY_FEATURE_COLLECTION = { type: "FeatureCollection", features: [] };

function markerIconHtml(markerType, isPrimary) {
  const meta = MARKER_TYPE_META[markerType] || MARKER_TYPE_META.outro;
  const size = isPrimary ? 32 : 26;
  const shadow = isPrimary
    ? "0 0 0 3px #FBBF24, 0 0 8px rgba(251,191,36,0.7)"
    : "0 0 0 2px rgba(255,255,255,0.25)";
  return `<span style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:9999px;background:${meta.color};color:#0f172a;font:700 12px 'Inter',sans-serif;border:2px solid #0f172a;box-shadow:${shadow};cursor:pointer;">${meta.label}</span>`;
}

function cropMarkerHtml(emoji) {
  return `<span style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;font-size:20px;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.6));">${emoji}</span>`;
}

function polygonCentroid(geometry) {
  if (!geometry || geometry.type !== "Polygon") return null;
  const ring = geometry.coordinates?.[0];
  if (!ring || ring.length === 0) return null;
  const sum = ring.reduce((acc, [lon, lat]) => [acc[0] + lon, acc[1] + lat], [0, 0]);
  return [sum[0] / ring.length, sum[1] / ring.length];
}

function formatDate(value, withTime = false) {
  if (!value) return null;
  const date = new Date(value);
  return withTime ? date.toLocaleString("pt-BR") : date.toLocaleDateString("pt-BR");
}

function plotTooltipHtml(props) {
  const lines = [`<strong>${props.name ?? "Talhão"}</strong>`];
  if (props.crop_display) {
    lines.push(`${cropEmoji(props.crop)} ${props.crop_display}`);
  }
  if (props.area_ha != null) {
    lines.push(`${props.area_ha} ha`);
  }
  lines.push(rainForecastLine(props.hours_until_rain));
  if (props.last_rain_at) {
    const mm = props.last_rain_mm != null ? ` (${props.last_rain_mm} mm)` : "";
    lines.push(`🌧️ Última chuva: ${formatDate(props.last_rain_at, true)}${mm}`);
  }
  if (props.current_wind_speed_kmh != null) {
    const direction = windDirectionLabel(props.current_wind_direction_deg);
    lines.push(`💨 Vento: ${props.current_wind_speed_kmh} km/h${direction ? ` (${direction})` : ""}`);
  }
  if (props.last_spray_at) {
    lines.push(`🧴 Última pulverização: ${formatDate(props.last_spray_at, true)}`);
  }
  if (props.planted_at) {
    lines.push(`🌱 Plantio: ${formatDate(props.planted_at)}`);
  }
  if (props.estimated_harvest_at) {
    lines.push(`🌾 Colheita prevista: ${formatDate(props.estimated_harvest_at)}`);
  }
  return lines.join("<br/>");
}

function buildPreviewFeatureCollection(coords, mode) {
  const features = coords.map((coord) => ({
    type: "Feature",
    geometry: { type: "Point", coordinates: coord },
    properties: {},
  }));

  if (coords.length >= 2) {
    const lineCoords = mode === "polygon" ? [...coords, coords[0]] : coords;
    features.push({
      type: "Feature",
      geometry: { type: "LineString", coordinates: lineCoords },
      properties: {},
    });
  }

  if (mode === "polygon" && coords.length >= 3) {
    features.push({
      type: "Feature",
      geometry: { type: "Polygon", coordinates: [[...coords, coords[0]]] },
      properties: {},
    });
  }

  return { type: "FeatureCollection", features };
}

function toolbarButtonClass(variant) {
  const base = "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors";
  if (variant === "active") return `${base} bg-red-500/90 text-white hover:bg-red-500`;
  if (variant === "disabled") return `${base} cursor-not-allowed text-slate-500`;
  if (variant === "primary") return `${base} bg-safra text-slate-950 hover:bg-emerald-400`;
  return `${base} bg-slate-800/80 text-slate-100 hover:bg-slate-700`;
}

export default function MapView({
  center,
  zoom = 15,
  plots = [],
  markers = [],
  onPolygonCreated,
  onMarkerCreated,
  height = "480px",
  rounded = true,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const cropMarkersRef = useRef([]);
  const poiMarkersRef = useRef([]);
  const drawCoordsRef = useRef([]);

  const [loaded, setLoaded] = useState(false);
  const [drawMode, setDrawMode] = useState(null);
  const [drawCoords, setDrawCoords] = useState([]);

  useEffect(() => {
    drawCoordsRef.current = drawCoords;
  }, [drawCoords]);

  // Map initialization (runs once)
  useEffect(() => {
    const [lat, lon] = center || [-15.78, -47.93];

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          esri: {
            type: "raster",
            tiles: [ESRI_IMAGERY_URL],
            tileSize: 256,
            maxzoom: 19,
            attribution: "Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics",
          },
        },
        layers: [{ id: "esri", type: "raster", source: "esri" }],
      },
      center: [lon, lat],
      zoom,
      attributionControl: false,
    });

    mapRef.current = map;

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-left");
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-left");

    map.on("load", () => {
      map.addSource("plots", { type: "geojson", data: EMPTY_FEATURE_COLLECTION });
      map.addLayer({
        id: "plots-fill",
        type: "fill",
        source: "plots",
        paint: {
          "fill-color": RAIN_FILL_COLOR,
          "fill-opacity": 0.45,
        },
      });
      map.addLayer({
        id: "plots-outline",
        type: "line",
        source: "plots",
        paint: { "line-color": "#0EA5E9", "line-width": 2 },
      });

      map.addSource("draw-preview", { type: "geojson", data: EMPTY_FEATURE_COLLECTION });
      map.addLayer({
        id: "draw-preview-fill",
        type: "fill",
        source: "draw-preview",
        filter: ["==", ["geometry-type"], "Polygon"],
        paint: { "fill-color": "#10B981", "fill-opacity": 0.2 },
      });
      map.addLayer({
        id: "draw-preview-line",
        type: "line",
        source: "draw-preview",
        filter: ["==", ["geometry-type"], "LineString"],
        paint: { "line-color": "#10B981", "line-width": 2, "line-dasharray": [2, 1] },
      });
      map.addLayer({
        id: "draw-preview-points",
        type: "circle",
        source: "draw-preview",
        filter: ["==", ["geometry-type"], "Point"],
        paint: {
          "circle-radius": 5,
          "circle-color": "#10B981",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#0f172a",
        },
      });

      const popup = new maplibregl.Popup({
        closeButton: false,
        closeOnClick: false,
        className: "agrowind-plot-popup",
      });

      map.on("mousemove", "plots-fill", (event) => {
        const feature = event.features?.[0];
        if (!feature) return;
        map.getCanvas().style.cursor = "pointer";
        popup.setLngLat(event.lngLat).setHTML(plotTooltipHtml(feature.properties)).addTo(map);
      });

      map.on("mouseleave", "plots-fill", () => {
        map.getCanvas().style.cursor = "";
        popup.remove();
      });

      setLoaded(true);
    });

    return () => {
      cropMarkersRef.current.forEach((marker) => marker.remove());
      poiMarkersRef.current.forEach((marker) => marker.remove());
      map.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync plot polygons + crop emoji markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;

    map.getSource("plots")?.setData({ type: "FeatureCollection", features: plots });

    cropMarkersRef.current.forEach((marker) => marker.remove());
    cropMarkersRef.current = [];

    plots.forEach((plot) => {
      const props = plot.properties || plot;
      const centroid = polygonCentroid(plot.geometry);
      if (!props.crop || !centroid) return;

      const el = document.createElement("div");
      el.style.pointerEvents = "none";
      el.innerHTML = cropMarkerHtml(cropEmoji(props.crop));

      const marker = new maplibregl.Marker({ element: el }).setLngLat(centroid).addTo(map);
      cropMarkersRef.current.push(marker);
    });
  }, [plots, loaded]);

  // Sync property markers (points of interest)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;

    poiMarkersRef.current.forEach((marker) => marker.remove());
    poiMarkersRef.current = [];

    markers.forEach((marker) => {
      const props = marker.properties || marker;
      const coords = marker.geometry?.coordinates;
      if (!coords) return;

      const el = document.createElement("div");
      el.innerHTML = markerIconHtml(props.marker_type, props.is_primary);

      const popup = new maplibregl.Popup({ offset: 16 }).setHTML(
        `<strong>${props.name}</strong>${props.is_primary ? " ⭐" : ""}<br/>${
          props.marker_type_display || props.marker_type
        }`
      );

      const mapMarker = new maplibregl.Marker({ element: el })
        .setLngLat(coords)
        .setPopup(popup)
        .addTo(map);
      poiMarkersRef.current.push(mapMarker);
    });
  }, [markers, loaded]);

  // Update draw preview while drawing
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;
    map.getSource("draw-preview")?.setData(buildPreviewFeatureCollection(drawCoords, drawMode));
  }, [drawCoords, drawMode, loaded]);

  const cancelDraw = () => {
    setDrawMode(null);
    setDrawCoords([]);
  };

  const startPolygonDraw = () => {
    setDrawMode("polygon");
    setDrawCoords([]);
  };

  const startPointDraw = () => {
    setDrawMode("point");
    setDrawCoords([]);
  };

  const finishPolygon = () => {
    const coords = drawCoordsRef.current;
    if (coords.length < 3) return;
    onPolygonCreated?.({
      type: "Feature",
      geometry: { type: "Polygon", coordinates: [[...coords, coords[0]]] },
      properties: {},
    });
    setDrawMode(null);
    setDrawCoords([]);
  };

  // Drawing interaction handlers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded || !drawMode) return;

    map.doubleClickZoom.disable();
    map.getCanvas().style.cursor = "crosshair";

    const handleClick = (event) => {
      const coords = [event.lngLat.lng, event.lngLat.lat];
      if (drawMode === "point") {
        onMarkerCreated?.({
          type: "Feature",
          geometry: { type: "Point", coordinates: coords },
          properties: {},
        });
        setDrawMode(null);
        setDrawCoords([]);
      } else {
        setDrawCoords((prev) => [...prev, coords]);
      }
    };

    const handleDblClick = (event) => {
      event.preventDefault();
      if (drawMode === "polygon") finishPolygon();
    };

    const handleKeyDown = (event) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName)) return;
      if (event.key === "Escape") cancelDraw();
      if (event.key === "Enter" && drawMode === "polygon") finishPolygon();
    };

    map.on("click", handleClick);
    map.on("dblclick", handleDblClick);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      map.off("click", handleClick);
      map.off("dblclick", handleDblClick);
      window.removeEventListener("keydown", handleKeyDown);
      map.doubleClickZoom.enable();
      map.getCanvas().style.cursor = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawMode, loaded]);

  const showRainLegend = plots.length > 0;

  return (
    <div className="relative" style={{ height, width: "100%" }}>
      <div
        ref={containerRef}
        className="h-full w-full"
        style={{ borderRadius: rounded ? "1rem" : 0, overflow: "hidden" }}
      />

      {(onPolygonCreated || onMarkerCreated) && (
        <div className="absolute right-3 top-3 z-10 flex flex-col items-end gap-2">
          <div className="flex flex-col gap-1 rounded-xl bg-slate-900/85 p-1.5 shadow-lg backdrop-blur">
            {onPolygonCreated && (
              <button
                type="button"
                onClick={drawMode === "polygon" ? cancelDraw : startPolygonDraw}
                className={toolbarButtonClass(drawMode === "polygon" ? "active" : "default")}
              >
                {drawMode === "polygon" ? <X size={16} /> : <Square size={16} />}
                {drawMode === "polygon" ? "Cancelar" : "Novo talhão"}
              </button>
            )}
            {onMarkerCreated && (
              <button
                type="button"
                onClick={drawMode === "point" ? cancelDraw : startPointDraw}
                className={toolbarButtonClass(drawMode === "point" ? "active" : "default")}
              >
                {drawMode === "point" ? <X size={16} /> : <MapPin size={16} />}
                {drawMode === "point" ? "Cancelar" : "Novo marcador"}
              </button>
            )}
            {drawMode === "polygon" && (
              <button
                type="button"
                onClick={finishPolygon}
                disabled={drawCoords.length < 3}
                className={toolbarButtonClass(drawCoords.length < 3 ? "disabled" : "primary")}
              >
                <Check size={16} />
                Concluir ({drawCoords.length})
              </button>
            )}
          </div>
          {drawMode === "polygon" && (
            <p className="max-w-[200px] rounded-lg bg-slate-900/85 p-2 text-[11px] leading-snug text-slate-300 backdrop-blur">
              Clique no mapa para adicionar pontos do talhão. Dê duplo clique, aperte Enter ou use
              "Concluir" para fechar o polígono.
            </p>
          )}
          {drawMode === "point" && (
            <p className="max-w-[200px] rounded-lg bg-slate-900/85 p-2 text-[11px] leading-snug text-slate-300 backdrop-blur">
              Clique no mapa para posicionar o marcador.
            </p>
          )}
        </div>
      )}

      {showRainLegend && (
        <div className="absolute bottom-3 right-3 z-10 rounded-xl bg-slate-900/85 p-2.5 text-slate-200 shadow-lg backdrop-blur">
          <p className="mb-1 text-[11px] font-semibold">Previsão de chuva</p>
          <div className="h-2 w-32 rounded-full bg-gradient-to-r from-[#EF4444] via-[#FACC15] to-[#10B981]" />
          <div className="mt-1 flex justify-between text-[10px] text-slate-400">
            <span>Iminente</span>
            <span>Sem previsão (16d)</span>
          </div>
        </div>
      )}
    </div>
  );
}
