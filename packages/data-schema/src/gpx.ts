import type { Greenway } from "./greenway";

/** XML-escape the five characters that are illegal in XML text/attribute values. */
function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Normalise a GreenwayGeometry into an array of line segments, where each
 * segment is an array of [lng, lat] coordinate pairs (GeoJSON order).
 * LineString => one segment; MultiLineString => one segment per line.
 */
function toSegments(
  geometry: Pick<Greenway, "geometry">["geometry"],
): number[][][] {
  if (geometry.type === "LineString") {
    return [geometry.coordinates as number[][]];
  }
  // MultiLineString
  return geometry.coordinates as number[][][];
}

/**
 * Serialise a greenway to a GPX 1.1 string.
 *
 * - One <trk> with the greenway name.
 * - One <trkseg> per line segment (LineString → 1 seg; MultiLineString → N segs).
 * - One <trkpt> per coordinate; GeoJSON order is [lng, lat] so lat = coord[1],
 *   lon = coord[0].
 * - The <gpx> root carries xmlns="http://www.topografix.com/GPX/1/1" which is
 *   MANDATORY for Strava / Gaia / Komoot to accept the file.
 */
export function greenwayToGpx(g: Pick<Greenway, "name" | "geometry">): string {
  const segments = toSegments(g.geometry);
  const escapedName = escapeXml(g.name);

  const trksegs = segments
    .map((seg) => {
      const trkpts = seg
        .map((coord) => {
          const lat = coord[1];
          const lon = coord[0];
          return `    <trkpt lat="${lat}" lon="${lon}"/>`;
        })
        .join("\n");
      return `  <trkseg>\n${trkpts}\n  </trkseg>`;
    })
    .join("\n");

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<gpx version="1.1" creator="charlotte-greenways" xmlns="http://www.topografix.com/GPX/1/1">`,
    `<trk>`,
    `<name>${escapedName}</name>`,
    trksegs,
    `</trk>`,
    `</gpx>`,
  ].join("\n");
}

/**
 * Return the filename for a greenway GPX download.
 * Slugs are already kebab-safe per the schema (^[a-z0-9-]+$).
 */
export function gpxFilename(slug: string): string {
  return `${slug}.gpx`;
}
