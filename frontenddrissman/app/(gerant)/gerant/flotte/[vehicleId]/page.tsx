import type { Metadata } from "next";
import { VehiclePage } from "@/views/manager-fleet";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Véhicule" };

export default async function Page({ params }: { params: Promise<{ vehicleId: string }> }) {
  return <VehiclePage vehicleId={(await params).vehicleId} />;
}
