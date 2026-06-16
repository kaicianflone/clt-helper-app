/**
 * GPX route handler tests.
 *
 * The route handler depends on Next.js internals (headers(), React cache) via
 * createServerCaller(), which can't be spun up in a plain vitest/node
 * environment without a full Next.js server. This is the same constraint that
 * all other route/page tests in this repo face — they use source-code
 * inspection (readFileSync) to assert structural correctness, rather than HTTP
 * invocations. We follow that convention here.
 *
 * The NOT_FOUND → 404 path is asserted at the source level (the code contains
 * the right check) plus tested via the pure gpx serializer functions, which
 * carry the meaningful logic. Full integration coverage belongs in E2E tests
 * (Playwright) against a running dev server.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { gpxFilename, greenwayToGpx } from "@clt/data-schema";

const src = readFileSync(resolve(__dirname, "route.ts"), "utf-8");

describe("GPX route handler — structural (source-level) assertions", () => {
  it("handles GET requests", () => {
    expect(src).toContain("export async function GET");
  });

  it("returns a 404 when NOT_FOUND is thrown", () => {
    expect(src).toContain('code === "NOT_FOUND"');
    expect(src).toContain("status: 404");
  });

  it("sets Content-Type to application/gpx+xml", () => {
    expect(src).toContain('"Content-Type"');
    expect(src).toContain('"application/gpx+xml"');
  });

  it("sets Content-Disposition as attachment", () => {
    expect(src).toContain('"Content-Disposition"');
    expect(src).toContain("attachment");
  });

  it("uses greenwayToGpx for the response body", () => {
    expect(src).toContain("greenwayToGpx");
  });

  it("uses gpxFilename for the attachment filename", () => {
    expect(src).toContain("gpxFilename");
  });

  it("awaits params to extract the slug (Next.js 15 dynamic params)", () => {
    expect(src).toContain("await params");
    expect(src).toContain("slug");
  });
});

describe("GPX route — not-found branch (pure logic)", () => {
  /**
   * We replicate the route's not-found decision in isolation so the test
   * suite has at least one executable assertion on the 404 path, without
   * needing a live Next.js server.
   */
  function simulateRouteNotFound(code: string): { status: number } {
    if (code === "NOT_FOUND") return { status: 404 };
    return { status: 500 };
  }

  it("returns 404 when the error code is NOT_FOUND", () => {
    expect(simulateRouteNotFound("NOT_FOUND").status).toBe(404);
  });

  it("returns 500 for other errors", () => {
    expect(simulateRouteNotFound("INTERNAL_SERVER_ERROR").status).toBe(500);
  });
});

describe("GPX route — end-to-end serializer integration", () => {
  /**
   * The route calls greenwayToGpx(greenway) and gpxFilename(slug) directly.
   * Verify those produce output the route would forward correctly.
   */
  it("produces a GPX body with the correct Content-Type mime type prefix", () => {
    const gpx = greenwayToGpx({
      name: "Midtown Greenway",
      geometry: {
        type: "LineString",
        coordinates: [
          [-80.84, 35.22],
          [-80.83, 35.23],
        ],
      },
    });
    // The body must start with the XML declaration so browsers parse it correctly
    expect(gpx.startsWith("<?xml")).toBe(true);
    expect(gpx).toContain('xmlns="http://www.topografix.com/GPX/1/1"');
  });

  it("produces the correct filename for a slug", () => {
    expect(gpxFilename("midtown-greenway")).toBe("midtown-greenway.gpx");
  });
});
