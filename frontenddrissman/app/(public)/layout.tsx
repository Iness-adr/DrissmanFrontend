import { PublicFooter } from "@/widgets/public-footer";
import { PublicHeader } from "@/widgets/public-header";

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <PublicHeader />
      {children}
      <PublicFooter />
    </>
  );
}
