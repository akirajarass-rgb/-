import type { Metadata } from "next";
import { StatsView } from "@/components/stats/stats-view";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t.nav.trainer.stats };

export default function StatsPage() {
  return <StatsView />;
}
