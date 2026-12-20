import { SpaceSectionPage } from "@/views/space";

export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  return <SpaceSectionPage role="MONITEUR" section={(await params).section} />;
}
