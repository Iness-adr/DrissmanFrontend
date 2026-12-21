import type { Metadata } from "next";
import { parseAbsenceStatus } from "@/entities/absence";
import { AbsenceQueuePage } from "@/views/absence-queue";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Justificatifs d’absence" };

type Props = { searchParams: Promise<{ status?: string; page?: string }> };

export default async function Page({ searchParams }: Props) {
  const { status, page } = await searchParams;
  return <AbsenceQueuePage status={parseAbsenceStatus(status)} page={Math.max(0, Number.parseInt(page ?? "0", 10) || 0)} />;
}
