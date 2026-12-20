import { SpaceSectionPage } from "@/views/space";

export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  return <SpaceSectionPage role="SUPER_ADMIN" section={(await params).section} />;
}
