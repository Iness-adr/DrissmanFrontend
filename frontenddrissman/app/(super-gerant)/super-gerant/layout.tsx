import { SpaceLayout } from "@/views/space";

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <SpaceLayout role="SUPER_GERANT">{children}</SpaceLayout>;
}
