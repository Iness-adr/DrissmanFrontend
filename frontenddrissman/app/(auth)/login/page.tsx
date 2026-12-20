import { LoginPage } from "@/views/login";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  return <LoginPage {...await searchParams} />;
}
