import type { Metadata } from "next";
import { ProfilePage } from "@/views/profile";

export const metadata: Metadata = { title: "Mon profil" };

export default function Page() {
  return <ProfilePage />;
}
