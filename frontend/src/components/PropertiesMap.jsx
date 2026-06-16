import maplibregl from "maplibre-gl";
import { useEffect, useRef, useState } from "react";

import { rainForecastLine } from "../utils/weather";

const ESRI_IMAGERY_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

const DEFAULT_CENTER = [-47.93, -15.78];

// 0h (chuva iminente) -> azul, 24h -> ciano, 48h+ ou sem previsão -> verde
const RAIN_COLOR_STOPS = [
  [0, [59, 130, 246]],
  [24, [34, 211, 238]],
  [48, [16, 185, 129]],
];

function rainColor(hoursUntilRain) {
  const hours = hoursUntilRain == null ? 48 : Math.min(Math.max(hoursUntilRain, 0), 48);
  for (let i = 0; i < RAIN_COLOR_STOPS.length - 1; i += 1) {
    const [h1, c1] = RAIN_COLOR_STOPS[i];
    const [h2, c2] = RAIN_COLOR_STOPS[i + 1];
    if (hours >= h1 && hours <= h2) {
      const t = (hours - h1) / (h2 - h1);
      const rgb = c1.map((channel, idx) => Math.round(channel + (c2[idx] - channel) * t));
      return `rgb(${rgb.join(",")})`;
    }
  }
  return `rgb(${RAIN_COLOR_STOPS[RAIN_COLOR_STOPS.length - 1][1].join(",")})`;
}

function markerHtml(property, isSelected) {
  const color = rainColor(property.hours_until_rain);
  const size = isSelected ? 22 : 16;
  const ring = isSelected ? "0 0 0 3px #FBBF24, 0 0 10px rgba(251,191,36,0.7)" : "0 0 0 2px rgba(255,255,255,0.3)";
  return `
    <div style="display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;">
      <div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:2px solid #0f172a;box-shadow:${ring};"></div>
      <div style="white-space:nowrap;background:rgba(15,23,42,0.85);color:#f8fafc;font:600 11px 'Inter',sans-serif;padding:2px 6px;border-radius:6px;">${property.name}</div>
    </div>
  `;
}

function propertyPopupHtml(property) {
  const lines = [`<strong>${property.name}</strong>`];
  if (property.municipality) {
    lines.push(`📍 ${property.municipality}${property.state ? ` - ${property.state}` : ""}`);
  }
  lines.push(rainForecastLine(property.hours_until_rain));
  lines.push(`🌾 ${property.plot_count ?? 0} talhão(ões) · 📌 ${property.marker_count ?? 0} marcador(es)`);
  return lines.join("<br/>");
}

export default function PropertiesMap({ properties = [], selectedId, onSelect, height = "100%" }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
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
            attribution: "Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics",
          },
        },
        layers: [{ id: "esri", type: "raster", source: "esri" }],
      },
      center: DEFAULT_CENTER,
      zoom: 4,
      attributionControl: false,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-left");
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-left");
    map.on("load", () => setLoaded(true));

    return () => {
      markersRef.current.forEach(({ marker }) => marker.remove());
      markersRef.current = [];
      map.remove();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;

    markersRef.current.forEach(({ marker }) => marker.remove());
    markersRef.current = [];

    const withCenter = properties.filter((property) => property.center);

    withCenter.forEach((property) => {
      const el = document.createElement("div");
      el.innerHTML = markerHtml(property, property.id === selectedId);
      el.addEventListener("click", () => onSelect?.(property.id));

      const popup = new maplibregl.Popup({ closeButton: false, offset: 18, className: "agrowind-plot-popup" }).setHTML(
        propertyPopupHtml(property)
      );
      el.addEventListener("mouseenter", () => popup.setLngLat([property.center.lon, property.center.lat]).addTo(map));
      el.addEventListener("mouseleave", () => popup.remove());

      const marker = new maplibregl.Marker({ element: el, anchor: "bottom" })
        .setLngLat([property.center.lon, property.center.lat])
        .addTo(map);
      markersRef.current.push({ marker, id: property.id });
    });

    if (withCenter.length > 0) {
      const bounds = new maplibregl.LngLatBounds();
      withCenter.forEach((property) => bounds.extend([property.center.lon, property.center.lat]));
      map.fitBounds(bounds, { padding: 80, maxZoom: 13, duration: 0 });
    }
  }, [properties, loaded, selectedId, onSelect]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded || !selectedId) return;
    const property = properties.find((item) => item.id === selectedId);
    if (property?.center) {
      map.flyTo({ center: [property.center.lon, property.center.lat], zoom: Math.max(map.getZoom(), 12) });
    }
  }, [selectedId, properties, loaded]);

  return <div ref={containerRef} className="h-full w-full" style={{ height }} />;
}
