import { SpaceLayout } from "@/views/space";

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <SpaceLayout role="MONITEUR">{children}</SpaceLayout>;
}
