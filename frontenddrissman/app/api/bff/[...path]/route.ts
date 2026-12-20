import type { NextRequest } from "next/server";
import { proxyBffRequest } from "@/shared/auth";

type RouteContext = { params: Promise<{ path: string[] }> };

async function handle(request: NextRequest, context: RouteContext) {
  return proxyBffRequest(request, (await context.params).path);
}

export { handle as DELETE, handle as GET, handle as PATCH, handle as POST, handle as PUT };
