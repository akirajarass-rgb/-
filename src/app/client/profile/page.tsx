import type { Metadata } from "next";
import { ClientProfile } from "@/components/client/client-profile";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t.nav.client.profile };

export default function ProfilePage() {
  return <ClientProfile />;
}
