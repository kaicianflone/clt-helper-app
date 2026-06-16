import { TRPCError } from "@trpc/server";

import { gpxFilename, greenwayToGpx } from "@clt/data-schema";
import { createServerCaller } from "~/trpc/server";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(_req: Request, { params }: RouteContext) {
  const { slug } = await params;

  let caller;
  try {
    caller = await createServerCaller();
  } catch {
    return new Response("Internal server error", { status: 500 });
  }

  let greenway;
  try {
    greenway = await caller.greenway.get({ slug });
  } catch (err) {
    if (err instanceof TRPCError && err.code === "NOT_FOUND") {
      return new Response(`Greenway not found: ${slug}`, { status: 404 });
    }
    return new Response("Internal server error", { status: 500 });
  }

  const body = greenwayToGpx(greenway);
  const filename = gpxFilename(slug);

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "application/gpx+xml",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
