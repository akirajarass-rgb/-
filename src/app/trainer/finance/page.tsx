import type { Metadata } from "next";
import { FinanceView } from "@/components/finance/finance-view";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t.nav.trainer.finance };

export default function FinancePage() {
  return <FinanceView />;
}
