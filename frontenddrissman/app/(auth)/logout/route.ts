import type { NextRequest } from "next/server";
import { logout } from "@/shared/auth";

export function POST(request: NextRequest) {
  return logout(request);
}
