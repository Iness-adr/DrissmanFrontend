import type { Metadata } from "next";
import { NotificationsPage } from "@/views/notifications";

export const metadata: Metadata = { title: "Notifications" };

export default async function Page({ searchParams }: { searchParams: Promise<{ nonlues?: string; page?: string }> }) {
  const { nonlues, page } = await searchParams;
  return <NotificationsPage unreadOnly={nonlues === "1"} page={Math.max(0, Number.parseInt(page ?? "0", 10) || 0)} />;
}
