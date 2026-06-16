import { describe, expect, it } from "vitest";
import { gpxFilename, greenwayToGpx } from "./gpx";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Count the occurrences of a literal substring in a string. */
function countOccurrences(haystack: string, needle: string): number {
  let count = 0;
  let pos = 0;
  while ((pos = haystack.indexOf(needle, pos)) !== -1) {
    count++;
    pos += needle.length;
  }
  return count;
}

// ---------------------------------------------------------------------------
// greenwayToGpx
// ---------------------------------------------------------------------------

describe("greenwayToGpx", () => {
  it("MultiLineString with 2 lines emits exactly 2 <trkseg>", () => {
    const gpx = greenwayToGpx({
      name: "Little Sugar Creek",
      geometry: {
        type: "MultiLineString",
        coordinates: [
          [
            [-80.84, 35.22],
            [-80.83, 35.23],
          ],
          [
            [-80.82, 35.24],
            [-80.81, 35.25],
          ],
        ],
      },
    });
    expect(countOccurrences(gpx, "<trkseg>")).toBe(2);
    expect(countOccurrences(gpx, "</trkseg>")).toBe(2);
  });

  it("LineString emits exactly 1 <trkseg> with the correct <trkpt> count", () => {
    const coords = [
      [-80.84, 35.22],
      [-80.83, 35.23],
      [-80.82, 35.24],
    ] as [number, number][];
    const gpx = greenwayToGpx({
      name: "Irwin Creek",
      geometry: {
        type: "LineString",
        coordinates: coords,
      },
    });
    expect(countOccurrences(gpx, "<trkseg>")).toBe(1);
    expect(countOccurrences(gpx, "<trkpt")).toBe(coords.length);
  });

  it("uses correct coordinate order: lat≈35, lon≈-80 for a Charlotte coord", () => {
    const gpx = greenwayToGpx({
      name: "Test Trail",
      geometry: {
        type: "LineString",
        // GeoJSON order: [lng, lat] = [-80.84, 35.22]
        coordinates: [
          [-80.84, 35.22],
          [-80.83, 35.23],
        ],
      },
    });
    // The first trkpt should have lat≈35 and lon≈-80
    const match = gpx.match(/trkpt lat="([^"]+)" lon="([^"]+)"/);
    expect(match).not.toBeNull();
    const [, latStr, lonStr] = match!;
    expect(latStr).toBeDefined();
    expect(lonStr).toBeDefined();
    const lat = parseFloat(latStr!);
    const lon = parseFloat(lonStr!);
    expect(lat).toBeCloseTo(35.22, 4); // lat should be ~35, not ~-80
    expect(lon).toBeCloseTo(-80.84, 4); // lon should be ~-80, not ~35
  });

  it("empty coordinates (LineString with 0 pts) produces well-formed XML and zero <trkpt>", () => {
    // The schema requires min(2) coords but the serializer must not crash on empty.
    const gpx = greenwayToGpx({
      name: "Empty Trail",
      geometry: {
        // Cast to bypass Zod — we're testing the serializer alone
        type: "LineString",
        coordinates: [] as unknown as [[number, number], ...([number, number])[]],
      },
    });
    expect(gpx).toContain("<?xml");
    expect(gpx).toContain("<gpx");
    expect(gpx).toContain("</gpx>");
    expect(countOccurrences(gpx, "<trkpt")).toBe(0);
  });

  it("XML-escapes special characters in the name", () => {
    const gpx = greenwayToGpx({
      name: `Mac & "Joe's" <Trail>`,
      geometry: {
        type: "LineString",
        coordinates: [
          [-80.84, 35.22],
          [-80.83, 35.23],
        ],
      },
    });
    // Must not contain raw (unescaped) & or < inside <name>...</name>
    const nameMatch = gpx.match(/<name>([\s\S]*?)<\/name>/);
    expect(nameMatch).not.toBeNull();
    const nameContent = nameMatch![1];
    expect(nameContent).toBeDefined();
    // A raw & would appear as & NOT followed by amp; / lt; / gt; / quot; / apos;
    expect(nameContent).not.toMatch(/&(?!(?:amp|lt|gt|quot|apos);)/);
    // A raw < would not be followed by / or a letter (it would be a tag start)
    expect(nameContent).not.toContain("<");    // raw less-than gone
    // Escaped forms must be present
    expect(nameContent).toContain("&amp;");
    expect(nameContent).toContain("&lt;");
    expect(nameContent).toContain("&gt;");
    expect(nameContent).toContain("&quot;");
    expect(nameContent).toContain("&apos;");
  });

  it('output contains xmlns="http://www.topografix.com/GPX/1/1"', () => {
    const gpx = greenwayToGpx({
      name: "Reedy Creek",
      geometry: {
        type: "LineString",
        coordinates: [
          [-80.74, 35.33],
          [-80.73, 35.34],
        ],
      },
    });
    expect(gpx).toContain('xmlns="http://www.topografix.com/GPX/1/1"');
  });
});

// ---------------------------------------------------------------------------
// gpxFilename
// ---------------------------------------------------------------------------

describe("gpxFilename", () => {
  it("appends .gpx to the slug", () => {
    expect(gpxFilename("little-sugar-creek")).toBe("little-sugar-creek.gpx");
    expect(gpxFilename("irwin-creek")).toBe("irwin-creek.gpx");
  });
});
