import { cookies } from "next/headers";
import { countUnread } from "@/entities/notification/server";
import { SESSION_COOKIE } from "@/shared/config";
import { PublicFooter } from "@/widgets/public-footer";
import { PublicHeader } from "@/widgets/public-header";

export default async function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  const signedIn = (await cookies()).has(SESSION_COOKIE);
  return (
    <>
      <a href="#contenu" className="skip-link">
        Aller au contenu
      </a>
      <PublicHeader signedIn={signedIn} unread={signedIn ? await countUnread() : null} />
      <div id="contenu" tabIndex={-1}>
        {children}
      </div>
      <PublicFooter />
    </>
  );
}
