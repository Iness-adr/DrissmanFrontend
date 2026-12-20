import type { NextRequest } from "next/server";
import { handleCallback } from "@/shared/auth";

export function GET(request: NextRequest) {
  return handleCallback(request);
}
