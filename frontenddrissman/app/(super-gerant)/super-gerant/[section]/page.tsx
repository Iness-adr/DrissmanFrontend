import { SpaceSectionPage } from "@/views/space";

export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  return <SpaceSectionPage role="SUPER_GERANT" section={(await params).section} />;
}
