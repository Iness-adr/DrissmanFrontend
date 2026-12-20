import type { Metadata } from "next";
import { MyPaymentsPage } from "@/views/my-payments";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Paiements" };

type Props = { searchParams: Promise<{ inscription?: string; page?: string }> };

export default async function Page({ searchParams }: Props) {
  const { inscription, page } = await searchParams;
  return <MyPaymentsPage enrollmentId={inscription} page={Math.max(0, Number.parseInt(page ?? "0", 10) || 0)} />;
}
