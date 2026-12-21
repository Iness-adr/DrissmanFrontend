import { AccountLayout } from "@/views/space";

export const dynamic = "force-dynamic";

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <AccountLayout>{children}</AccountLayout>;
}
