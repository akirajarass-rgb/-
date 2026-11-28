import type { Metadata } from "next";
import { ClientMembershipView } from "@/components/client/client-membership";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t.nav.client.membership };

export default function MembershipPage() {
  return <ClientMembershipView />;
}
