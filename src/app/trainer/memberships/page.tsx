import type { Metadata } from "next";
import { MembershipsView } from "@/components/trainer/memberships-view";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t.nav.trainer.memberships };

export default function TrainerMembershipsPage() {
  return <MembershipsView />;
}
