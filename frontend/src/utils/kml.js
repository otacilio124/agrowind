import { kml } from "@tmcw/togeojson";
import JSZip from "jszip";

/**
 * Remove a coordenada de altitude (Z) que arquivos do Google Earth costumam
 * incluir — o PostGIS/GeoDjango deste projeto trabalha apenas em 2D.
 */
function stripAltitude(coordinates) {
  if (typeof coordinates[0] === "number") {
    return [coordinates[0], coordinates[1]];
  }
  return coordinates.map(stripAltitude);
}

/**
 * Lê um arquivo .kml ou .kmz (Google Earth/My Maps) e retorna uma
 * FeatureCollection GeoJSON com coordenadas 2D.
 */
export async function parseKmlOrKmz(file) {
  const name = file.name.toLowerCase();
  let kmlText;

  if (name.endsWith(".kmz")) {
    const zip = await JSZip.loadAsync(file);
    const kmlEntry = Object.values(zip.files).find((entry) =>
      entry.name.toLowerCase().endsWith(".kml")
    );
    if (!kmlEntry) {
      throw new Error("O arquivo KMZ não contém nenhum documento KML.");
    }
    kmlText = await kmlEntry.async("text");
  } else {
    kmlText = await file.text();
  }

  const dom = new DOMParser().parseFromString(kmlText, "text/xml");
  if (dom.querySelector("parsererror")) {
    throw new Error("Não foi possível interpretar o arquivo KML.");
  }

  const geojson = kml(dom);

  return {
    type: "FeatureCollection",
    features: geojson.features.map((feature) => ({
      ...feature,
      geometry: {
        ...feature.geometry,
        coordinates: stripAltitude(feature.geometry.coordinates),
      },
    })),
  };
}
