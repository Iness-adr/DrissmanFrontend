import type { Metadata } from "next";
import { NetworkVehiclePage } from "@/views/network-fleet";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Véhicule" };

export default async function Page({ params }: { params: Promise<{ vehicleId: string }> }) {
  return <NetworkVehiclePage vehicleId={(await params).vehicleId} />;
}
