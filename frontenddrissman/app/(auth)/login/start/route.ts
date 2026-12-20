import type { NextRequest } from "next/server";
import { startLogin } from "@/shared/auth";

export function GET(request: NextRequest) {
  return startLogin(request);
}
